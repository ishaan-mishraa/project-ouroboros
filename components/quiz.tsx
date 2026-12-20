"use client";

import { useRef, useState } from "react";
import { formatDay } from "@/lib/format";
import type { Question } from "@/lib/quiz";

const ROUND = 5;

export function Quiz({ questions }: { questions: Question[] }) {
  const [start, setStart] = useState(0);
  const [at, setAt] = useState(0);
  const [score, setScore] = useState(0);
  const [given, setGiven] = useState<string | null>(null);
  const top = useRef<HTMLParagraphElement>(null);
  const length = Math.min(ROUND, questions.length);
  const q = questions[(start + at) % questions.length]!;

  const go = (next: () => void) => {
    next();
    setGiven(null);
    top.current?.focus();
  };

  if (at >= length) {
    return (
      <div className="quiz">
        <p className="quiz-step" ref={top} tabIndex={-1}>Finished</p>
        <h2>You got {score} of {length}</h2>
        <p className="lede">{score === length ? "You read the news closely." : score >= length / 2 ? "Not bad. They do sound alike sometimes." : "Harder than it looks. Many governments say the same things."}</p>
        {questions.length > length && <button type="button" className="button" onClick={() => go(() => { setStart((s) => s + length); setAt(0); setScore(0); })}>Play again</button>}
      </div>
    );
  }

  return (
    <div className="quiz">
      <p className="quiz-step" ref={top} tabIndex={-1}>Question {at + 1} of {length}</p>
      <blockquote>{q.text}</blockquote>
      <div className="options">
        {q.options.map((o) => (
          <button key={o} type="button" disabled={given !== null} data-right={given !== null && o === q.answer ? true : undefined} data-wrong={given === o && o !== q.answer ? true : undefined} onClick={() => { setGiven(o); if (o === q.answer) setScore((s) => s + 1); }}>{o}</button>
        ))}
      </div>
      <div aria-live="polite">
        {given && (
          <div className="answer">
            <p><strong>{given === q.answer ? "Right." : "No."}</strong> It was {q.answer}{q.speaker ? `, ${q.speaker}` : ""}. <a href={q.url} target="_blank" rel="noreferrer">{q.source}</a>, {formatDay(q.date)}</p>
            <button type="button" className="button" onClick={() => go(() => setAt((n) => n + 1))}>{at + 1 === length ? "See your score" : "Next"}</button>
          </div>
        )}
      </div>
    </div>
  );
}
