"use client";

import React, { useState } from "react";

export default function ReleaseUpdates({ apiBase }: { apiBase: string }) {
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setStatus("");
    setSubmitting(true);
    try {
      const response = await fetch(`${apiBase}/api/release-updates`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, consent }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to sign up");
      setStatus("You're signed up for release updates.");
      setEmail("");
      setConsent(false);
    } catch (signupError) {
      setError(signupError instanceof Error ? signupError.message : "Unable to sign up");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="max-w-6xl mx-auto px-4 py-8" aria-labelledby="release-updates-heading">
      <h2 id="release-updates-heading" className="text-xl font-semibold text-slate-100">Get release updates</h2>
      <form onSubmit={handleSubmit} className="mt-3 max-w-xl space-y-3">
        <label htmlFor="release-updates-email" className="block text-sm text-slate-200">Email address</label>
        <input id="release-updates-email" type="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} className="input-polished w-full" autoComplete="email" />
        <label className="flex items-start gap-2 text-sm text-slate-200">
          <input type="checkbox" required checked={consent} onChange={(event) => setConsent(event.target.checked)} className="mt-1" />
          <span>I agree to receive InfraCostIQ release updates by email. I can unsubscribe from any update.</span>
        </label>
        <button type="submit" disabled={submitting} className="rounded bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{submitting ? "Signing up..." : "Sign up"}</button>
        {status ? <p role="status" className="text-sm text-emerald-300">{status}</p> : null}
        {error ? <p role="alert" className="text-sm text-rose-300">{error}</p> : null}
      </form>
    </section>
  );
}