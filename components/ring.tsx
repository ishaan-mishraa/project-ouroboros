"use client";

import Link from "next/link";
import { useId, useMemo } from "react";
import { buildRing, CX, CY, R, VIEW } from "@/lib/ring";
import type { Claim, Conflict } from "@/lib/types";

type Props = { claims: Claim[]; conflicts: Conflict[]; visible: Set<number>; selected: number | null; onSelect: (id: number) => void };

export function Ring({ claims, conflicts, visible, selected, onSelect }: Props) {
  const mask = useId();
  const { segments, links, head } = useMemo(() => buildRing(claims, conflicts), [claims, conflicts]);
  const active = new Set(links.find((l) => l.id === selected)?.actors);
  const ordered = [...links].sort((a, b) => Number(a.id === selected) - Number(b.id === selected)); // selected drawn last, on top

  return (
    <svg className="ring" viewBox={VIEW} role="group" aria-label="Actors around a snake biting its tail, joined where their claims conflict. The same conflicts are listed below.">
      <defs>
        <mask id={mask} maskUnits="userSpaceOnUse" x="0" y="0" width={CX * 2} height={CY * 2}>
          <circle className="ring-reveal" cx={CX} cy={CY} r={R} pathLength={1} transform={`rotate(-90 ${CX} ${CY})`} />
        </mask>
      </defs>

      <g className="ring-links">
        {ordered.filter((l) => visible.has(l.id)).map((l) => (
          <g key={l.id} className={`ring-link is-${l.type}`} data-selected={l.id === selected || undefined} onClick={() => onSelect(l.id)} aria-hidden="true">
            <path className="ring-hit" d={l.path} />
            <path className="ring-line" d={l.path} />
          </g>
        ))}
      </g>

      <g mask={`url(#${mask})`}>
        {segments.map((s, i) => (
          <path key={s.slug} className="ring-body" data-tone={i % 2} data-active={active.has(s.slug) || undefined} d={s.path} />
        ))}
      </g>
      <g className="ring-head" transform={head} aria-hidden="true">
        <path d="M-2 -15C14 -31 44 -31 70 -13C58 -8 46 -5 34 -1C46 3 56 8 64 16C42 29 14 28 -2 15Z" />
        <circle cx="31" cy="-14" r="4" />
      </g>

      {segments.map((s) => (
        <Link key={s.slug} href={`/actor/${s.slug}`} className="ring-label" data-active={active.has(s.slug) || undefined}>
          <text x={s.label.x} y={s.label.y} textAnchor={s.label.anchor} dominantBaseline="middle">{s.name}</text>
        </Link>
      ))}
    </svg>
  );
}
