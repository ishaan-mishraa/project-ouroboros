"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { byFame, CHOICE_NAME, CHOICES, decodeSet, draw, encode, QUESTIONS, VOTERS, type Choice } from "@/lib/ballot";
import { count } from "@/lib/format";
import { VoteMap } from "./vote-map";

const TONE: Record<string, string> = { y: "var(--snake)", n: "var(--self)", a: "#e0b13c", "-": "#93aa9c" };
const BLANK = "#93aa9c";
const asChoice = (s: string | null) => CHOICES.find(([c]) => c === s)?.[0];
const list = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0]);

export function Ballot({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const params = useSearchParams();
  // The first vote can be cast on the home page, and a friend's ballot can be answered again.
  const start = Number(params.get("q") ?? NaN);
  const first = QUESTIONS[start] ? asChoice(params.get("first")) : undefined;
  const [set] = useState(() => decodeSet(params.get("same")) ?? draw(Math.random, first ? start : undefined));
  const [votes, setVotes] = useState<Choice[]>(first ? [first] : []);
  const [at, setAt] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);

  const number = set[at]!;
  const q = QUESTIONS[number]!;
  const mine = votes[at];
  const last = at === set.length - 1;
  const total = q.yes + q.no + q.abstain;
  const tally = { y: q.yes, n: q.no, a: q.abstain };

  const dots = useMemo(() => VOTERS.map((v) => ({ slug: v.slug, name: v.name, tone: mine ? TONE[v.votes[number]!]! : BLANK, note: mine ? CHOICE_NAME[v.votes[number]!]! : "" })), [number, mine]);
  const voted = (c: Choice) => VOTERS.filter((v) => v.votes[number] === c).sort(byFame).slice(0, 5).map((v) => v.name);

  const cast = (c: Choice) => setVotes((v) => { const next = [...v]; next[at] = c; return next; });
  const go = (to: number) => {
    setAt(to);
    heading.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  return (
    <div className="stage vote" data-started={at > 0 || undefined}>
      <div className="stage-ring">
        {children}
        <VoteMap label={mine ? `How the world voted: ${q.yes} yes, ${q.no} no, ${q.abstain} abstained.` : "The members of the UN. Vote to see how each of them voted."} dots={dots} />
        <ul className="key" data-on={mine ? true : undefined}>
          {[...CHOICES, ["-", "Did not vote"] as const].map(([c, name]) => <li key={c}><i style={{ background: TONE[c] }} />{name}</li>)}
        </ul>
      </div>
      <section className="reading" aria-live="polite" aria-label="Your vote">
        <div className="reading-body" key={`${at}${mine ?? ""}`}>
          <p className="reading-topic">Vote {at + 1} of {set.length}. {q.title}</p>
          <h2 ref={heading} tabIndex={-1}>{q.question}</h2>
          <p className="reading-why">{q.about}</p>
          {!mine ? (
            <div className="cast">{CHOICES.map(([c, name]) => <button key={c} type="button" className={`cast-${c}`} onClick={() => cast(c)}>{name}</button>)}</div>
          ) : (
            <div className="outcome">
              <p className="outcome-lead">{mine === "a" ? `You abstained, like ${count(tally.a, "country", "countries")}.` : `You voted ${mine === "y" ? "yes" : "no"}, like ${count(tally[mine], "country", "countries")}.`}</p>
              <div className="tally" aria-hidden="true">{CHOICES.map(([c]) => tally[c] > 0 && <span key={c} style={{ flexGrow: Math.max(tally[c], total * 0.012), background: TONE[c] }} />)}</div>
              <dl>
                {CHOICES.map(([c, name]) => (
                  <div key={c} data-mine={mine === c || undefined}>
                    <dt><i style={{ background: TONE[c] }} />{name} <b>{tally[c]}</b></dt>
                    <dd>{tally[c] ? `${list(voted(c))}${tally[c] > 5 ? ", among others" : ""}` : "Nobody"}</dd>
                  </div>
                ))}
              </dl>
              <p className="votes">{q.after} <a href={`https://undocs.org/${q.symbol}`} target="_blank" rel="noreferrer">Read the resolution</a>, {q.date.slice(0, 4)}.</p>
            </div>
          )}
        </div>
        <div className="pager">
          {at > 0 ? <button type="button" onClick={() => go(at - 1)}>Back</button> : <span />}
          {mine && (last
            ? <button type="button" className="button" onClick={() => router.push(`/vote/${encode(set.map((n, i) => ({ q: n, choice: votes[i]! })))}`)}>See who you vote like</button>
            : <button type="button" className="button" onClick={() => go(at + 1)}>Next vote</button>)}
        </div>
      </section>
    </div>
  );
}
