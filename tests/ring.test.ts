import { expect, it } from "vitest";
import sample from "@/data/sample.json";
import { buildRing } from "@/lib/ring";
import type { Claim, Conflict } from "@/lib/types";

const claims = sample.claims as Claim[];
const byId = new Map(claims.map((c) => [c.id, c]));
const conflicts = sample.conflicts.map((c) => ({ ...c, a: byId.get(c.a)!, b: byId.get(c.b)! })) as Conflict[];

it("gives every conflict a line and every actor a separate stretch", () => {
  const { segments, links } = buildRing(claims, conflicts);
  expect(links).toHaveLength(conflicts.length);
  segments.slice(1).forEach((s, i) => expect(s.from).toBeGreaterThan(segments[i]!.to));
  expect(segments.at(-1)!.to).toBeLessThan(Math.PI * 2);
});

it("draws valid numbers with no data, one actor, or far too many", () => {
  expect(buildRing([], []).segments).toEqual([]);
  expect(JSON.stringify(buildRing(claims.slice(0, 1), []))).not.toContain("NaN");
  const crowd = Array.from({ length: 80 }, (_, i) => ({ ...claims[0]!, id: 100 + i, actor: `a${i}`, actorName: `A${i}` }));
  const ring = buildRing([...crowd, ...claims], conflicts);
  expect(ring.segments.length).toBeLessThanOrEqual(14);
  expect(ring.links).toHaveLength(conflicts.length);
});

it("keeps lines between the same two actors from crossing", () => {
  const { links } = buildRing(claims, conflicts);
  const same = links.filter((l) => [...l.actors].sort().join() === "russia,united-kingdom").map((l) => (l.actors[0] === "russia" ? l.ends : [l.ends[1], l.ends[0]]));
  expect(same.length).toBeGreaterThan(1);
  const side = (a: { x: number; y: number }, b: { x: number; y: number }, p: { x: number; y: number }) => Math.sign((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x));
  const [first, ...rest] = same;
  for (const l of rest) expect(side(first![0]!, first![1]!, l[0]!)).toBe(side(first![0]!, first![1]!, l[1]!));
});
