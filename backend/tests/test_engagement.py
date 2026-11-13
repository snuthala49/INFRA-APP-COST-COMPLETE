import sqlite3

import requests

from app import app
from utils import engagement


def test_analytics_stores_only_daily_aggregate_counts(monkeypatch, tmp_path):
    database_path = tmp_path / "analytics.sqlite3"
    monkeypatch.setenv("ANALYTICS_DB_PATH", str(database_path))
    client = app.test_client()
    assert client.post("/api/analytics", json={"event": "page_view"}).status_code == 204
    assert client.post("/api/analytics", json={"event": "page_view"}).status_code == 204
    assert client.post("/api/analytics", json={"event": "estimate_created"}).status_code == 204
    with sqlite3.connect(database_path) as database:
        columns = [column[1] for column in database.execute("PRAGMA table_info(daily_events)")]
        rows = list(database.execute("SELECT event, count FROM daily_events ORDER BY event"))
    assert columns == ["date", "event", "count"]
    assert rows == [("estimate_created", 1), ("page_view", 2)]


def test_analytics_rejects_personal_data_and_unknown_events(monkeypatch, tmp_path):
    monkeypatch.setenv("ANALYTICS_DB_PATH", str(tmp_path / "events.sqlite3"))
    client = app.test_client()
    assert client.post("/api/analytics", json={"event": "page_view", "email": "person@example.com"}).status_code == 400
    assert client.post("/api/analytics", json={"event": "person@example.com"}).status_code == 400
    assert client.post("/api/analytics", json={"event": ["page_view"]}).status_code == 400
    assert not (tmp_path / "events.sqlite3").exists()


def test_signup_requires_valid_email_and_explicit_consent(monkeypatch):
    monkeypatch.delenv("RESEND_CONTACTS_API_KEY", raising=False)
    monkeypatch.delenv("RESEND_SEGMENT_ID", raising=False)
    client = app.test_client()
    assert client.post("/api/release-updates", json={"email": "bad", "consent": True}).status_code == 400
    assert client.post("/api/release-updates", json={"email": "person@example.com", "consent": False}).status_code == 400
    assert client.post("/api/release-updates", json={"email": "person@example.com", "consent": "true"}).status_code == 400
    assert client.post("/api/release-updates", json={"email": "person@example.com", "consent": True}).status_code == 503


def test_signup_submits_to_configured_segment(monkeypatch):
    monkeypatch.setenv("RESEND_CONTACTS_API_KEY", "test-key")
    monkeypatch.setenv("RESEND_SEGMENT_ID", "test-segment")
    calls = []

    class Response:
        def raise_for_status(self):
            return None

    def fake_post(url, **kwargs):
        calls.append((url, kwargs))
        return Response()

    monkeypatch.setattr(engagement.requests, "post", fake_post)
    response = app.test_client().post("/api/release-updates", json={"email": "person@example.com", "consent": True})
    assert response.status_code == 201
    assert response.get_json() == {"status": "subscribed"}
    assert calls[0][1]["json"] == {"email": "person@example.com", "segments": [{"id": "test-segment"}]}
    assert calls[0][1]["timeout"] == 10


def test_signup_provider_failure_does_not_expose_sensitive_data(monkeypatch):
    monkeypatch.setenv("RESEND_CONTACTS_API_KEY", "test-key")
    monkeypatch.setenv("RESEND_SEGMENT_ID", "test-segment")

    def fake_post(*args, **kwargs):
        raise requests.RequestException("test-key person@example.com")

    monkeypatch.setattr(engagement.requests, "post", fake_post)
    response = app.test_client().post("/api/release-updates", json={"email": "person@example.com", "consent": True})
    assert response.status_code == 503
    assert response.get_json() == {"error": "Release updates are temporarily unavailable"}
    assert b"person@example.com" not in response.data
    assert b"test-key" not in response.data