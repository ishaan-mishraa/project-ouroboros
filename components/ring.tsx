"use client";

import Link from "next/link";
import { useId, useMemo, useState } from "react";
import { shortName } from "@/lib/format";
import { buildRing, CX, CY, R, VIEW } from "@/lib/ring";
import type { Claim, Conflict } from "@/lib/types";

type Props = { claims: Claim[]; conflicts: Conflict[]; visible: Set<number>; selected: number | null; onSelect: (id: number) => void };

export function Ring({ claims, conflicts, visible, selected, onSelect }: Props) {
  const mask = useId();
  const [hovered, setHovered] = useState<string | null>(null);
  const { segments, links, head } = useMemo(() => buildRing(claims, conflicts), [claims, conflicts]);
  const active = new Set(links.find((l) => l.id === selected)?.actors);
  const ordered = [...links].sort((a, b) => Number(a.id === selected) - Number(b.id === selected)); // selected drawn last, on top
  const hover = (slug: string) => ({ onMouseEnter: () => setHovered(slug), onMouseLeave: () => setHovered(null) });

  return (
    <svg className="ring" viewBox={VIEW} role="group" data-hovering={hovered ? true : undefined} aria-label="Actors around a snake biting its tail, joined where their claims conflict. The same conflicts are listed below.">
      <defs>
        <mask id={mask} maskUnits="userSpaceOnUse" x="0" y="0" width={CX * 2} height={CY * 2}>
          <circle className="ring-reveal" cx={CX} cy={CY} r={R} pathLength={1} transform={`rotate(-96 ${CX} ${CY})`} />
        </mask>
      </defs>

      <g className="ring-links">
        {ordered.filter((l) => visible.has(l.id)).map((l) => (
          <g
            key={l.id}
            className={`ring-link is-${l.type}`}
            data-selected={l.id === selected || undefined}
            data-near={(hovered && l.actors.includes(hovered)) || undefined}
            onClick={() => onSelect(l.id)}
            aria-hidden="true"
          >
            <path className="ring-hit" d={l.path} />
            <path className="ring-line" d={l.path} pathLength={l.type === "gap" ? undefined : 1} />
            {l.ends.map((p, i) => <circle key={i} className="ring-end" cx={p.x} cy={p.y} r="7" />)}
          </g>
        ))}
      </g>

      <g mask={`url(#${mask})`}>
        {segments.map((s, i) => (
          <g key={s.slug} className="ring-body" data-tone={i % 2} data-active={active.has(s.slug) || undefined} data-near={hovered === s.slug || undefined} {...hover(s.slug)}>
            <path d={s.path} />
            <path className="ring-scales" d={s.scales} />
          </g>
        ))}
      </g>
      <g className="ring-head" transform={head} aria-hidden="true">
        <path d="M-3 -16C6 -25 22 -33 42 -30C56 -28 68 -21 76 -12C62 -10 48 -6 34 0C48 5 60 10 69 18C56 28 40 32 24 29C12 27 3 22 -3 16Z" />
        <circle cx="33" cy="-15" r="5.5" />
        <ellipse cx="33.5" cy="-15" rx="1.6" ry="4.4" />
      </g>

      {segments.map((s) => (
        <Link key={s.slug} href={`/actor/${s.slug}`} className="ring-label" data-active={active.has(s.slug) || undefined} {...hover(s.slug)}>
          <text x={s.label.x} y={s.label.y} textAnchor={s.label.anchor} dominantBaseline="middle">{shortName(s.name)}<title>{s.name}</title></text>
        </Link>
      ))}
    </svg>
  );
}
