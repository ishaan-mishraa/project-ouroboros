import world from "../data/world.json";

export const { width: WIDTH, height: HEIGHT, dots: DOTS } = world;
const PLACES = world.places as unknown as Record<string, [number, number]>;
const APART = 17; // least distance between two places, so each can be told apart and tapped

export type Spot = { slug: string; x: number; y: number };

/** Puts each country on the map, nudging close neighbours apart. Those the map does not know are left out. */
export function place(slugs: string[], apart = APART): Map<string, Spot> {
  const spots = [...new Set(slugs)].sort().flatMap((slug): Spot[] => (PLACES[slug] ? [{ slug, x: PLACES[slug][0], y: PLACES[slug][1] }] : []));
  for (let round = 0; round < 60; round++) {
    let moved = false;
    for (const [i, a] of spots.entries()) {
      for (const b of spots.slice(i + 1)) {
        let [dx, dy] = [b.x - a.x, b.y - a.y];
        if (!dx && !dy) [dx, dy] = [Math.cos(i), Math.sin(i)];
        const d = Math.hypot(dx, dy);
        if (d >= apart - 0.1) continue;
        const push = (apart - d) / 2 / d;
        a.x -= dx * push; a.y -= dy * push; b.x += dx * push; b.y += dy * push;
        moved = true;
      }
    }
    if (!moved) break;
  }
  return new Map(spots.map((s) => [s.slug, s]));
}

const f = (n: number) => n.toFixed(1);

/** An arc between two places, or a small loop at one. `lane` keeps several lines between one pair apart. */
export function arc(a: Spot, b: Spot, lane = 0): string {
  if (a.slug === b.slug) {
    const r = 15 + lane * 6;
    return `M${f(a.x - 5)} ${f(a.y - 5)}C${f(a.x - r * 1.5)} ${f(a.y - r * 2.4)} ${f(a.x + r * 1.5)} ${f(a.y - r * 2.4)} ${f(a.x + 5)} ${f(a.y - 5)}`;
  }
  const [from, to] = a.x <= b.x ? [a, b] : [b, a];
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  const d = Math.hypot(dx, dy);
  const lift = Math.min(0.32 * d + 14, 130) + lane * 11;
  return `M${f(from.x)} ${f(from.y)}Q${f((from.x + to.x) / 2 + (dy / d) * lift)} ${f((from.y + to.y) / 2 - (dx / d) * lift)} ${f(to.x)} ${f(to.y)}`;
}
