"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { conflictTitle, count, TYPE_LABEL } from "@/lib/format";
import type { Story } from "@/lib/stories";
import { TOPICS, type Claim, type ConflictType, type Topic } from "@/lib/types";
import { ClaimBlock } from "./claim";
import { LineMark } from "./line-mark";
import { Report } from "./report";
import { Ring } from "./ring";

const TYPES: ConflictType[] = ["reversal", "gap", "dispute"];

type Props = { claims: Claim[]; stories: Story[]; votes: Record<number, string>; children: React.ReactNode };

export function Explorer({ claims, stories, votes, children }: Props) {
  const [type, setType] = useState<ConflictType | null>(null);
  const [topic, setTopic] = useState<Topic | "">("");
  const [picked, setPicked] = useState<number | null>(null);
  const stage = useRef<HTMLDivElement>(null);

  const leads = useMemo(() => stories.map((s) => s.lead), [stories]);
  const shown = useMemo(() => stories.filter((s) => (!type || s.type === type) && (!topic || s.topic === topic)), [stories, type, topic]);
  const visible = useMemo(() => new Set(shown.map((s) => s.id)), [shown]);
  const current = shown.find((s) => s.id === picked) ?? shown[0];
  const topics = useMemo(() => [...new Set(stories.map((s) => s.topic))], [stories]);

  const step = (by: number) => {
    const next = shown[(shown.findIndex((s) => s.id === current?.id) + by + shown.length) % shown.length];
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
          <Ring claims={claims} conflicts={leads} visible={visible} selected={current?.id ?? null} onSelect={setPicked} />
        </div>
        <section className="reading" aria-live="polite" aria-label="Selected conflict" ref={stage}>
          {current ? (
            <>
              <div className="reading-body" key={current.id}>
                <p className="reading-topic">{TOPICS[current.topic]}</p>
                <h2>{conflictTitle(current.lead)}</h2>
                <p className="reading-why">{current.lead.explanation}</p>
                <div className={`pair is-${current.type}`}>
                  <ClaimBlock claim={current.lead.a} />
                  <ClaimBlock claim={current.lead.b} />
                </div>
                {votes[current.id] && <p className="votes">{votes[current.id]}</p>}
                <div className="reading-more">
                  <Link href={`/conflict/${current.id}`}>{current.earlier.length ? `See the full story, with ${count(current.earlier.length, "earlier clash", "earlier clashes")}` : "Open and share"}</Link>
                  <Report conflict={current.id} />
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
            <div>
              <h2>No conflicts here yet</h2>
              <p className="reading-why">{stories.length ? "Nothing matches these filters. Choose another topic or type." : "Conflicts appear once two claims on the same subject collide. News is read once a day."}</p>
            </div>
          )}
        </section>
      </div>

      {stories.length > 0 && (
        <section className="index" aria-labelledby="index-title">
          <div className="index-head">
            <h2 id="index-title">All conflicts</h2>
            <div className="filters">
              <div className="types" role="group" aria-label="Type of conflict">
                {TYPES.map((t) => (
                  <button key={t} type="button" className={`is-${t}`} aria-pressed={type === t} onClick={() => setType(type === t ? null : t)}>
                    <LineMark type={t} />
                    {TYPE_LABEL[t]} <span>{stories.filter((s) => s.type === t).length}</span>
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
            {shown.map((s) => (
              <li key={s.id}>
                <button type="button" className={`row is-${s.type}`} aria-pressed={s.id === current?.id} onClick={() => pickFromList(s.id)}>
                  <span className="row-title"><LineMark type={s.type} />{conflictTitle(s.lead)}</span>
                  <span className="row-why">{s.lead.explanation}</span>
                  <span className="row-topic">{TOPICS[s.topic]}{s.earlier.length > 0 && <small>{count(s.earlier.length + 1, "clash", "clashes")}</small>}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
