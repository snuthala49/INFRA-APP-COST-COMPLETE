import os
import re
import sqlite3
from datetime import datetime, timezone
from pathlib import Path

import requests


ALLOWED_ANALYTICS_EVENTS = {"page_view", "estimate_created"}
DEFAULT_ANALYTICS_PATH = Path(__file__).resolve().parent.parent / "cache" / "analytics.sqlite3"


def record_event(event):
    if event not in ALLOWED_ANALYTICS_EVENTS:
        raise ValueError("Unsupported analytics event")
    database_path = Path(os.environ.get("ANALYTICS_DB_PATH", DEFAULT_ANALYTICS_PATH))
    database_path.parent.mkdir(parents=True, exist_ok=True)
    date = datetime.now(timezone.utc).date().isoformat()
    with sqlite3.connect(database_path, timeout=5) as database:
        database.execute("CREATE TABLE IF NOT EXISTS daily_events (date TEXT NOT NULL, event TEXT NOT NULL, count INTEGER NOT NULL, PRIMARY KEY (date, event))")
        database.execute(
            "INSERT INTO daily_events (date, event, count) VALUES (?, ?, 1) ON CONFLICT(date, event) DO UPDATE SET count = count + 1",
            (date, event),
        )


def subscribe_to_updates(email, consent):
    if not isinstance(email, str) or len(email) > 254 or not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", email.strip()):
        raise ValueError("Enter a valid email address")
    if consent is not True:
        raise ValueError("Consent is required")
    api_key = os.environ.get("RESEND_CONTACTS_API_KEY")
    segment_id = os.environ.get("RESEND_SEGMENT_ID")
    if not api_key or not segment_id:
        raise RuntimeError("Release updates are not configured")
    response = requests.post(
        "https://api.resend.com/contacts",
        headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
        json={"email": email.strip(), "segments": [{"id": segment_id}]},
        timeout=10,
    )
    response.raise_for_status()