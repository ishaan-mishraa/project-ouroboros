"use client";

import { useMemo } from "react";
import { buildYears, VIEW } from "@/lib/ring";
import { FIRST_YEAR, LAST_YEAR, type PairBrief } from "@/lib/then-and-now";
import { SnakeHead } from "./snake-head";

/** The snake as a calendar, from 1946 at the tail to 2024 at the head. Each line joins what was said then to what was said later. */
export function Years({ pairs, selected, onSelect }: { pairs: PairBrief[]; selected: PairBrief; onSelect: (id: string) => void }) {
  const { segments, links, head } = useMemo(() => buildYears(pairs.map((p) => ({ id: p.id, from: p.then.year, to: p.now.year })), FIRST_YEAR, LAST_YEAR), [pairs]);
  const ordered = [...links].sort((a, b) => Number(a.id === selected.id) - Number(b.id === selected.id));
  return (
    <svg className="ring years" viewBox={VIEW} role="group" aria-label={`A snake as a calendar, from ${FIRST_YEAR} at its tail to ${LAST_YEAR} at its head. The same pairs are listed below.`}>
      <g className="ring-links">
        {ordered.map((l) => (
          <g key={l.id} className="ring-link is-reversal" data-selected={l.id === selected.id || undefined} onClick={() => onSelect(l.id)} aria-hidden="true">
            <path className="ring-hit" d={l.path} />
            <path className="ring-line" d={l.path} pathLength={1} />
            {l.ends.map((p, i) => <circle key={i} className="ring-end" cx={p.x} cy={p.y} r="7" />)}
            {l.id === selected.id && l.marks.map((p, i) => <text key={i} x={p.x} y={p.y} textAnchor="middle" dominantBaseline="middle">{i ? selected.now.year : selected.then.year}</text>)}
          </g>
        ))}
      </g>
      {segments.map((s, i) => (
        <g key={s.year} className="ring-body" data-tone={i % 2}>
          <path d={s.path} />
          <path className="ring-scales" d={s.scales} />
        </g>
      ))}
      <SnakeHead transform={head} />
      {segments.map((s) => <g key={s.year} className="ring-label"><text x={s.label.x} y={s.label.y} textAnchor={s.label.anchor} dominantBaseline="middle">{s.name}</text></g>)}
    </svg>
  );
}
