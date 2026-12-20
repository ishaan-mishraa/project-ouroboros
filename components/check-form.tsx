"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import type { CheckResult } from "@/lib/check";
import { count } from "@/lib/format";
import { ClaimBlock } from "./claim";

export function CheckForm({ actors, enabled }: { actors: string[]; enabled: boolean }) {
  const asked = useSearchParams().get("statement")?.slice(0, 400) ?? "";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CheckResult | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/check", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.fromEntries(data)) });
      const body = await res.json();
      if (res.ok) setResult(body);
      else setError(body.error);
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <form className="check" onSubmit={submit}>
        <label htmlFor="statement">Statement</label>
        <textarea id="statement" name="statement" rows={4} required minLength={15} maxLength={400} defaultValue={asked} placeholder="Iran will keep the Strait of Hormuz closed." />
        <label htmlFor="actor">Who said it <span>(optional)</span></label>
        <input id="actor" name="actor" list="actors" maxLength={80} autoComplete="off" />
        <datalist id="actors">{actors.map((a) => <option key={a} value={a} />)}</datalist>
        <button type="submit" disabled={busy || !enabled}>{busy ? "Checking…" : "Check statement"}</button>
        <p className="note">Your text is read by Google’s Gemini and is not saved here.</p>
        {!enabled && <p className="note">Checking is off on this copy because no database is connected.</p>}
      </form>
      <div aria-live="polite">
        {error && <p className="error">{error}</p>}
        {result && (
          <section className="check-result">
            <h2>{result.conflicts.length ? `Conflicts with ${count(result.conflicts.length, "claim")} on record` : "Nothing on record conflicts with this"}</h2>
            {result.conflicts.map(({ claim, explanation, question }) => (
              <div key={claim.id} className="pair is-dispute"><div><h3>{question}</h3><p>{explanation}</p></div><ClaimBlock claim={claim} /></div>
            ))}
            {result.consistent.length > 0 && (
              <details open={!result.conflicts.length}>
                <summary>{count(result.consistent.length, "related claim")} that {result.consistent.length === 1 ? "does" : "do"} not conflict</summary>
                {result.consistent.map((c) => <ClaimBlock key={c.id} claim={c} />)}
              </details>
            )}
            {!result.conflicts.length && !result.consistent.length && <p>No claim in the record is close to this subject yet.</p>}
          </section>
        )}
      </div>
    </>
  );
}
