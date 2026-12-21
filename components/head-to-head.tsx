"use client";

import { useState } from "react";
import { agreement, CHOICE_NAME, QUESTIONS, VOTERS } from "@/lib/ballot";
import { withThe } from "@/lib/format";

/** One ballot beside any country's real votes. */
export function HeadToHead({ ballot, start }: { ballot: string; start: string }) {
  const [slug, setSlug] = useState(start);
  const them = VOTERS.find((v) => v.slug === slug)!;
  const same = [...them.votes].filter((v, i) => v === ballot[i]).length;
  const { counted } = agreement(ballot, them.votes);
  return (
    <section className="head-to-head" aria-labelledby="h2h">
      <h2 id="h2h">Compare with your own country</h2>
      <label>
        <span className="sr-only">Country</span>
        <select value={slug} onChange={(e) => setSlug(e.target.value)}>{VOTERS.map((v) => <option key={v.slug} value={v.slug}>{v.name}</option>)}</select>
      </label>
      <p aria-live="polite">The same as {withThe(them.name)} on <strong>{same} of {counted}</strong> votes{counted < QUESTIONS.length ? " it took part in" : ""}.</p>
      <table>
        <thead><tr><th scope="col">Vote</th><th scope="col">You</th><th scope="col">{them.name}</th></tr></thead>
        <tbody>
          {QUESTIONS.map((q, i) => (
            <tr key={q.id} data-same={them.votes[i] === ballot[i] || undefined}>
              <th scope="row">{q.title}</th><td>{CHOICE_NAME[ballot[i]!]}</td><td>{CHOICE_NAME[them.votes[i]!]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
