"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { conflictTitle, count, whoClashes } from "@/lib/format";
import type { Story } from "@/lib/stories";
import { KIND_IDS, KINDS, TOPICS, type Claim, type ConflictKind, type Topic } from "@/lib/types";
import { ClaimBlock } from "./claim";
import { LineMark } from "./line-mark";
import { Report } from "./report";
import { Ring } from "./ring";
import { ViewSwitch } from "./view-switch";
import { World, type MapLink, type MapPlace } from "./world";

const VIEWS = [["ring", "Ring"], ["map", "Map"]] as const;

type Props = { claims: Claim[]; stories: Story[]; votes: Record<number, string>; feature: React.ReactNode; children: React.ReactNode };

export function Explorer({ claims, stories, votes, feature, children }: Props) {
  const [view, setView] = useState<"ring" | "map">("ring");
  const [kind, setKind] = useState<ConflictKind | "">("");
  const [topic, setTopic] = useState<Topic | "">("");
  const [picked, setPicked] = useState<number | null>(null);
  const stage = useRef<HTMLDivElement>(null);

  const leads = useMemo(() => stories.map((s) => s.lead), [stories]);
  const shown = useMemo(() => stories.filter((s) => (!kind || s.lead.kind === kind) && (!topic || s.topic === topic)), [stories, kind, topic]);
  const visible = useMemo(() => new Set(shown.map((s) => s.id)), [shown]);
  const current = shown.find((s) => s.id === picked) ?? shown[0];
  const places = useMemo(() => {
    const all = new Map<string, MapPlace>();
    for (const c of [...claims, ...leads.flatMap((l) => [l.a, l.b])]) all.set(c.actor, { slug: c.actor, name: c.actorName, size: (all.get(c.actor)?.size ?? 0) + 1 });
    return [...all.values()];
  }, [claims, leads]);
  const links = useMemo(() => shown.map(({ lead }): MapLink => ({ id: lead.id, type: lead.type, actors: [lead.a.actor, lead.b.actor] })), [shown]);
  const kinds = KIND_IDS.filter((k) => stories.some((s) => s.lead.kind === k));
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
          <div className="stage-tools"><ViewSwitch label="View" options={VIEWS} value={view} onChange={setView} /></div>
          {view === "ring"
            ? <Ring claims={claims} conflicts={leads} visible={visible} selected={current?.id ?? null} onSelect={setPicked} />
            : <World label="World map, with lines where claims conflict. The same conflicts are listed below." places={places} links={links} selected={current?.id ?? null} onSelect={setPicked} active={current ? [current.lead.a.actor, current.lead.b.actor] : []} />}
        </div>
        <section className="reading" aria-live="polite" aria-label="Selected conflict" ref={stage}>
          {current ? (
            <>
              <div className="reading-body" key={current.id}>
                <p className="reading-topic">{KINDS[current.lead.kind].label}, {TOPICS[current.topic]}</p>
                <h2>{conflictTitle(current.lead)}</h2>
                <p className="reading-why">{current.lead.explanation}</p>
                <div className={`pair is-${current.type}`}>
                  <ClaimBlock claim={current.lead.a} answer={current.lead.answers?.[0]} />
                  <ClaimBlock claim={current.lead.b} answer={current.lead.answers?.[1]} />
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
              <p className="reading-why">{stories.length ? "Nothing matches these filters. Choose another topic or kind." : "Conflicts appear once two claims on the same subject collide. News is read once a day."}</p>
            </div>
          )}
        </section>
      </div>

      {feature}

      {stories.length > 0 && (
        <section className="index" aria-labelledby="index-title">
          <div className="index-head">
            <h2 id="index-title">All conflicts</h2>
            <div className="filters">
              <div className="types" role="group" aria-label="Kind of conflict">
                {kinds.map((k) => (
                  <button key={k} type="button" className={`is-${KINDS[k].type}`} title={KINDS[k].about} aria-pressed={kind === k} onClick={() => setKind(kind === k ? "" : k)}>
                    <LineMark type={KINDS[k].type} />
                    {KINDS[k].label} <span>{stories.filter((s) => s.lead.kind === k).length}</span>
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
                  <span className="row-why">{s.lead.question && <strong>{whoClashes(s.lead)}. </strong>}{s.lead.explanation}</span>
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
