"use client";

import { useMemo, useRef, useState } from "react";
import { conflictTitle, TYPE_LABEL } from "@/lib/format";
import { TOPICS, type Claim, type Conflict, type ConflictType, type Topic } from "@/lib/types";
import { ClaimBlock } from "./claim";
import { LineMark } from "./line-mark";
import { Ring } from "./ring";

const TYPES: ConflictType[] = ["reversal", "gap", "dispute"];

export function Explorer({ claims, conflicts, children }: { claims: Claim[]; conflicts: Conflict[]; children: React.ReactNode }) {
  const [type, setType] = useState<ConflictType | null>(null);
  const [topic, setTopic] = useState<Topic | "">("");
  const [picked, setPicked] = useState<number | null>(null);
  const stage = useRef<HTMLDivElement>(null);

  const shown = useMemo(() => conflicts.filter((c) => (!type || c.type === type) && (!topic || c.a.topic === topic)), [conflicts, type, topic]);
  const visible = useMemo(() => new Set(shown.map((c) => c.id)), [shown]);
  const current = shown.find((c) => c.id === picked) ?? shown[0];
  const topics = useMemo(() => [...new Set(conflicts.map((c) => c.a.topic))], [conflicts]);

  const step = (by: number) => {
    const next = shown[(shown.findIndex((c) => c.id === current?.id) + by + shown.length) % shown.length];
    if (next) setPicked(next.id);
  };

  const pickFromList = (id: number) => {
    setPicked(id);
    const instant = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    stage.current?.scrollIntoView({ block: "nearest", behavior: instant ? "auto" : "smooth" });
  };

  return (
    <>
      <div className="stage">
        <div className="stage-ring">
          {children}
          <Ring claims={claims} conflicts={conflicts} visible={visible} selected={current?.id ?? null} onSelect={setPicked} />
        </div>
        <section className="reading" aria-live="polite" aria-label="Selected conflict" ref={stage}>
          {current ? (
            <>
              <div className="reading-body" key={current.id}>
              <p className="reading-topic">{TOPICS[current.a.topic]}</p>
              <h2>{conflictTitle(current)}</h2>
              <p className="reading-why">{current.explanation}</p>
              <div className={`pair is-${current.type}`}>
                <ClaimBlock claim={current.a} />
                <ClaimBlock claim={current.b} />
              </div>
              </div>
              {shown.length > 1 && (
                <div className="pager">
                  <button type="button" onClick={() => step(-1)}>Previous</button>
                  <span>{shown.indexOf(current) + 1} of {shown.length}</span>
                  <button type="button" onClick={() => step(1)}>Next</button>
                </div>
              )}
            </>
          ) : (
            <>
              <h2>No conflicts here yet</h2>
              <p className="reading-why">{conflicts.length ? "Nothing matches these filters. Choose another topic or type." : "Conflicts appear once two claims on the same subject collide. News is read once a day."}</p>
            </>
          )}
        </section>
      </div>

      {conflicts.length > 0 && (
        <section className="index" aria-labelledby="index-title">
          <div className="index-head">
            <h2 id="index-title">All conflicts</h2>
            <div className="filters">
              <div className="types" role="group" aria-label="Type of conflict">
                {TYPES.map((t) => (
                  <button key={t} type="button" className={`is-${t}`} aria-pressed={type === t} onClick={() => setType(type === t ? null : t)}>
                    <LineMark type={t} />
                    {TYPE_LABEL[t]} <span>{conflicts.filter((c) => c.type === t).length}</span>
                  </button>
                ))}
              </div>
              <label>
                <span className="sr-only">Topic</span>
                <select value={topic} onChange={(e) => setTopic(e.target.value as Topic | "")}>
                  <option value="">All topics</option>
                  {topics.map((t) => <option key={t} value={t}>{TOPICS[t]}</option>)}
                </select>
              </label>
            </div>
          </div>
          <ul>
            {shown.map((c) => (
              <li key={c.id}>
                <button type="button" className={`row is-${c.type}`} aria-pressed={c.id === current?.id} onClick={() => pickFromList(c.id)}>
                  <span className="row-title"><LineMark type={c.type} />{conflictTitle(c)}</span>
                  <span className="row-why">{c.explanation}</span>
                  <span className="row-topic">{TOPICS[c.a.topic]}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
