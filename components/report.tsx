"use client";

import { useState } from "react";

const REASONS = [
  ["same-event", "Same event, told differently"],
  ["misread", "A claim is misread"],
  ["no-clash", "They do not clash"],
] as const;

/** Lets a reader flag a conflict. Only the reason is stored. */
export function Report({ conflict }: { conflict: number }) {
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState<string | null>(null);

  async function send(reason: string) {
    setState("busy");
    setError(null);
    try {
      const res = await fetch("/api/report", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ conflict, reason }) });
      if (res.ok) return setState("done");
      setError((await res.json()).error);
    } catch {
      setError("Could not reach the server. Try again.");
    }
    setState("idle");
  }

  if (state === "done") return <p className="report-done" role="status">Thanks. It will be reviewed.</p>;
  return (
    <details className="report">
      <summary>This looks wrong</summary>
      <div>
        {REASONS.map(([id, label]) => (
          <button key={id} type="button" disabled={state === "busy"} onClick={() => send(id)}>{label}</button>
        ))}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
    </details>
  );
}
