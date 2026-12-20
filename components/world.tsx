"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { ConflictType } from "@/lib/types";
import { arc, DOTS, HEIGHT, place, WIDTH } from "@/lib/world";

export type MapPlace = { slug: string; name: string; size: number };
export type MapLink = { id: number; type: ConflictType; actors: [string, string] };
type Props = {
  label: string;
  places: MapPlace[];
  active: string[]; // places picked out with their name
  links?: MapLink[];
  selected?: number | null;
  onSelect?: (id: number) => void;
  onPick?: (slug: string) => void; // without it, a place opens the country's page
};

const NO_LINKS: MapLink[] = [];

/** The world in dots, without borders. Where a border runs is often what the claims are about. */
export function World({ label, places, active, links = NO_LINKS, selected = null, onSelect, onPick }: Props) {
  const [hovered, setHovered] = useState<string | null>(null);
  const spots = useMemo(() => place(places.map((p) => p.slug)), [places]);
  const lines = useMemo(() => {
    const lanes = new Map<string, number>();
    return links.flatMap((l) => {
      const [a, b] = l.actors.map((s) => spots.get(s));
      if (!a || !b) return [];
      const key = [...l.actors].sort().join("|");
      const lane = lanes.get(key) ?? 0;
      lanes.set(key, lane + 1);
      return [{ ...l, path: arc(a, b, lane) }];
    });
  }, [links, spots]);
  const ordered = [...lines].sort((a, b) => Number(a.id === selected) - Number(b.id === selected));
  const named = places.filter((p) => active.includes(p.slug) || p.slug === hovered);

  return (
    <svg className="world" viewBox={`72 -34 ${WIDTH - 100} ${HEIGHT + 44}`} role="group" aria-label={label} data-hovering={hovered ? true : undefined}>
      <path className="world-land" d={DOTS} />
      <g className="ring-links">
        {ordered.map((l) => (
          <g key={l.id} className={`ring-link is-${l.type}`} data-selected={l.id === selected || undefined} data-near={(hovered && l.actors.includes(hovered)) || undefined} onClick={() => onSelect?.(l.id)} aria-hidden="true">
            <path className="ring-hit" d={l.path} />
            <path className="ring-line" d={l.path} pathLength={l.type === "gap" ? undefined : 1} />
          </g>
        ))}
      </g>
      {places.map((p) => {
        const s = spots.get(p.slug);
        if (!s) return null;
        const on = active.includes(p.slug);
        const props = { className: "world-place", "data-active": on || undefined, onMouseEnter: () => setHovered(p.slug), onMouseLeave: () => setHovered(null) };
        const dot = (
          <>
            <circle className="world-hit" cx={s.x} cy={s.y} r="11" />
            <circle className="world-spot" cx={s.x} cy={s.y} r={Math.min(4 + Math.sqrt(p.size) * 0.75, 8.5)} />
            <title>{p.name}</title>
          </>
        );
        if (!onPick) return <Link key={p.slug} href={`/actor/${p.slug}`} aria-label={p.name} {...props}>{dot}</Link>;
        const key = (e: React.KeyboardEvent) => {
          if (e.key !== "Enter" && e.key !== " ") return;
          e.preventDefault();
          onPick(p.slug);
        };
        return <g key={p.slug} role="button" tabIndex={0} aria-label={p.name} aria-pressed={on} onClick={() => onPick(p.slug)} onKeyDown={key} {...props}>{dot}</g>;
      })}
      <g className="world-names" aria-hidden="true">
        {named.map((p) => {
          const s = spots.get(p.slug);
          if (!s) return null;
          // Two names lean away from each other, so neighbours stay readable.
          const other = named.length === 2 ? spots.get(named.find((n) => n !== p)!.slug) : undefined;
          const left = s.x > WIDTH - 230 || (other !== undefined && s.x < other.x && s.x > 260);
          return <text key={p.slug} x={s.x + (left ? -14 : 14)} y={s.y + 7} textAnchor={left ? "end" : "start"}>{p.name}</text>;
        })}
      </g>
    </svg>
  );
}
