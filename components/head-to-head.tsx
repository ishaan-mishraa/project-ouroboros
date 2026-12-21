"use client";

import { useState } from "react";
import { agreement, CHOICE_NAME, QUESTIONS, VOTERS, type Answer } from "@/lib/ballot";
import { withThe } from "@/lib/format";

/** One ballot beside any country's real votes. */
export function HeadToHead({ answers, start }: { answers: Answer[]; start: string }) {
  const [slug, setSlug] = useState(start);
  const them = VOTERS.find((v) => v.slug === slug)!;
  const same = answers.filter((a) => them.votes[a.q] === a.choice).length;
  const { counted } = agreement(answers, them.votes);
  return (
    <section className="head-to-head" aria-labelledby="h2h">
      <h2 id="h2h">Compare with your own country</h2>
      <label>
        <span className="sr-only">Country</span>
        <select value={slug} onChange={(e) => setSlug(e.target.value)}>{VOTERS.map((v) => <option key={v.slug} value={v.slug}>{v.name}</option>)}</select>
      </label>
      <p aria-live="polite">The same as {withThe(them.name)} on <strong>{same} of {counted}</strong> votes{counted < answers.length ? " it took part in" : ""}.</p>
      <table>
        <thead><tr><th scope="col">Vote</th><th scope="col">You</th><th scope="col">{them.name}</th></tr></thead>
        <tbody>
          {answers.map(({ q, choice }) => (
            <tr key={q} data-same={them.votes[q] === choice || undefined}>
              <th scope="row">{QUESTIONS[q]!.title}</th><td>{CHOICE_NAME[choice]}</td><td>{CHOICE_NAME[them.votes[q]!]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
