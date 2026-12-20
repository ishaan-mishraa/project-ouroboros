import type { Claim, Conflict, ConflictType } from "./types";

// Geometry for the snake. Angles are radians, clockwise from the top. The tail tip starts
// just after the top, the body thickens on its way round, and the head closes the circle.

export const CX = 520;
export const CY = 396;
export const R = 326;
export const VIEW = `0 0 ${CX * 2} ${CY * 2}`;

const TAIL = -0.07; // inside the open mouth
const NECK = Math.PI * 2 - 0.2;
const GAP = 0.014;
const MAX_ACTORS = 14;

export type Segment = { slug: string; name: string; claims: number; from: number; to: number; path: string; scales: string; label: { x: number; y: number; anchor: "start" | "middle" | "end" } };
export type Point = { x: number; y: number };
export type Link = { id: number; type: ConflictType; path: string; ends: [Point, Point]; actors: [string, string] };

const f = (n: number) => n.toFixed(1);
const at = (angle: number, radius: number) => ({ x: CX + radius * Math.sin(angle), y: CY - radius * Math.cos(angle) });

const HEAD = (({ x, y }) => `translate(${f(x)} ${f(y)}) rotate(${f((NECK * 180) / Math.PI)})`)(at(NECK + 0.005, R));

/** Half the body's thickness: a thin tail, a full body, a slight neck. */
function girth(angle: number) {
  const t = (angle - TAIL) / (NECK - TAIL);
  const body = 4 + 17 * Math.min(1, t / 0.6) ** 0.8;
  const neck = t > 0.93 ? 1 - ((t - 0.93) / 0.07) * 0.22 : 1;
  return body * neck;
}

function band(from: number, to: number) {
  const steps = Math.max(2, Math.ceil((to - from) / 0.03));
  const angles = Array.from({ length: steps + 1 }, (_, i) => from + ((to - from) * i) / steps);
  const edge = (side: 1 | -1) => angles.map((a) => at(a, R + side * girth(a))).map((p) => `${f(p.x)} ${f(p.y)}`);
  return `M${edge(1).join("L")}L${edge(-1).reverse().join("L")}Z`;
}

/** A row of diamond scales down the middle of one stretch, growing and shrinking with the body. */
function scales(from: number, to: number) {
  const out: string[] = [];
  const n = Math.floor((to - from) / 0.052);
  const step = (to - from) / Math.max(1, n);
  for (let i = 0; i < n; i++) {
    const a = from + step * (i + 0.5);
    const w = girth(a) * 0.52;
    if (w < 3) continue;
    const l = step * 0.4;
    out.push(`M${[at(a - l, R), at(a, R + w), at(a + l, R), at(a, R - w)].map((p) => `${f(p.x)} ${f(p.y)}`).join("L")}Z`);
  }
  return out.join("");
}

/** The same snake as a calendar: the tail is the first year, the head the last, and a line joins the two years of a pair. */
export function buildYears(pairs: { id: string; from: number; to: number }[], first: number, last: number) {
  const angle = (year: number) => TAIL + 0.1 + ((NECK - TAIL - 0.16) * (year - first)) / (last - first);
  const decades = [first, ...Array.from({ length: 20 }, (_, i) => Math.ceil((first + 1) / 10) * 10 + i * 10).filter((y) => y < last)];
  const segments = decades.map((year, i) => {
    const from = i ? angle(year) + GAP / 2 : TAIL;
    const to = i + 1 < decades.length ? angle(decades[i + 1]!) - GAP / 2 : NECK;
    const mid = (from + to) / 2;
    const side = Math.sin(mid);
    const p = at(mid, R + (Math.abs(side) > 0.22 ? 40 : 54));
    return { year, name: i ? `${year}s` : String(year), path: band(from, to), scales: scales(from, to), label: { x: p.x, y: p.y, anchor: side > 0.22 ? ("start" as const) : side < -0.22 ? ("end" as const) : ("middle" as const) } };
  });
  const links = pairs.map((p) => {
    const [s, t] = [angle(p.from), angle(p.to)];
    const [a, b, m, n] = [at(s, R - girth(s) - 5), at(t, R - girth(t) - 5), at(s, R * 0.3), at(t, R * 0.3)];
    const apart = Math.max(0, 0.36 - (t - s)) / 2; // the two year labels never sit on each other
    const marks = [at(s - apart, R - girth(s) - 46), at(t + apart, R - girth(t) - 46)] as [Point, Point];
    return { id: p.id, ends: [a, b] as [Point, Point], marks, path: `M${f(a.x)} ${f(a.y)}C${f(m.x)} ${f(m.y)} ${f(n.x)} ${f(n.y)} ${f(b.x)} ${f(b.y)}` };
  });
  return { segments, links, head: HEAD };
}

export function buildRing(claims: Claim[], conflicts: Conflict[]): { segments: Segment[]; links: Link[]; head: string } {
  const actors = new Map<string, { name: string; claims: number; conflicts: number }>();
  for (const c of claims) {
    const a = actors.get(c.actor) ?? { name: c.actorName, claims: 0, conflicts: 0 };
    a.claims++;
    actors.set(c.actor, a);
  }
  for (const c of conflicts) {
    for (const side of [c.a, c.b]) {
      const a = actors.get(side.actor) ?? { name: side.actorName, claims: 1, conflicts: 0 };
      a.conflicts++;
      actors.set(side.actor, a);
    }
  }

  // Actors in a conflict always get a place.
  const ranked = [...actors.entries()]
    .sort(([, x], [, y]) => Number(y.conflicts > 0) - Number(x.conflicts > 0) || y.claims - x.claims)
    .slice(0, MAX_ACTORS)
    .sort(([s, x], [t, y]) => y.conflicts - x.conflicts || y.claims - x.claims || s.localeCompare(t));
  // Deal them onto alternate halves, so the actors that clash most face each other across the ring.
  const shown = [...ranked.filter((_, i) => i % 2 === 0), ...ranked.filter((_, i) => i % 2 === 1)];

  const weight = (n: number) => Math.sqrt(n) + 0.35;
  const total = shown.reduce((sum, [, a]) => sum + weight(a.claims), 0);
  const room = NECK - TAIL - GAP * Math.max(0, shown.length - 1);
  let cursor = TAIL;
  const segments = shown.map(([slug, a]): Segment => {
    const from = cursor;
    const to = from + (room * weight(a.claims)) / total;
    cursor = to + GAP;
    const mid = (from + to) / 2;
    const side = Math.sin(mid);
    const p = at(mid, R + (Math.abs(side) > 0.22 ? 40 : 54));
    return { slug, name: a.name, claims: a.claims, from, to, path: band(from, to), scales: scales(from, to), label: { x: p.x, y: p.y - Math.cos(mid) * 6, anchor: side > 0.22 ? "start" : side < -0.22 ? "end" : "middle" } };
  });

  // Each conflict gets its own landing point on each actor, ordered to reduce crossings.
  const place = new Map(segments.map((s) => [s.slug, s]));
  const drawn = conflicts.filter((c) => place.has(c.a.actor) && place.has(c.b.actor));
  const ends = new Map<string, { id: number; end: 0 | 1; toward: number; tie: number }[]>();
  for (const c of drawn) {
    const [a, b] = [place.get(c.a.actor)!, place.get(c.b.actor)!];
    const mid = (s: Segment) => (s.from + s.to) / 2;
    const toward = (me: Segment, other: Segment) => (me === other ? Math.PI : (mid(other) - mid(me) + Math.PI * 2) % (Math.PI * 2));
    const tie = a.slug < b.slug ? c.id : -c.id; // opposite order at each end, so lines between one pair run side by side
    ends.set(a.slug, [...(ends.get(a.slug) ?? []), { id: c.id, end: 0, toward: toward(a, b), tie }]);
    ends.set(b.slug, [...(ends.get(b.slug) ?? []), { id: c.id, end: 1, toward: toward(b, a), tie: -tie }]);
  }
  const landing = new Map<string, number>();
  for (const [slug, list] of ends) {
    const s = place.get(slug)!;
    list.sort((x, y) => y.toward - x.toward || x.tie - y.tie);
    list.forEach((e, i) => landing.set(`${e.id}:${e.end}`, s.from + ((s.to - s.from) * (i + 0.5)) / list.length));
  }

  const links = drawn.map((c): Link => {
    const [p, q] = [landing.get(`${c.id}:0`)!, landing.get(`${c.id}:1`)!];
    const [a, b] = [at(p, R - girth(p) - 5), at(q, R - girth(q) - 5)];
    let [m, n] = [at(p, R * 0.32), at(q, R * 0.32)];
    if (c.a.actor === c.b.actor) {
      // A self-contradiction loops out of an actor's own stretch of body and back into it.
      const dir = p < q ? -1 : 1;
      [m, n] = [at(p + dir * 0.28, R * 0.42), at(q - dir * 0.28, R * 0.42)];
    }
    return { id: c.id, type: c.type, ends: [a, b], actors: [c.a.actor, c.b.actor], path: `M${f(a.x)} ${f(a.y)}C${f(m.x)} ${f(m.y)} ${f(n.x)} ${f(n.y)} ${f(b.x)} ${f(b.y)}` };
  });

  return { segments, links, head: HEAD };
}
