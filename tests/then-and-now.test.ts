import { describe, expect, it } from "vitest";
import { canonicalActor } from "@/lib/actors";
import { buildYears } from "@/lib/ring";
import { brief, FIRST_YEAR, LAST_YEAR, pairOfTheDay, PAIRS } from "@/lib/then-and-now";
import { TOPIC_IDS } from "@/lib/types";
import { arc, HEIGHT, place, WIDTH } from "@/lib/world";

describe("then and now", () => {
  it("every pair is one question with two different answers, earlier first", () => {
    expect(new Set(PAIRS.map((p) => p.id)).size).toBe(PAIRS.length);
    for (const p of PAIRS) {
      expect(p.question, p.id).toMatch(/\?$/);
      expect(p.then.answer, p.id).not.toBe(p.now.answer);
      expect(p.then.year, p.id).toBeLessThan(p.now.year);
      expect(p.then.year).toBeGreaterThanOrEqual(FIRST_YEAR);
      expect(p.now.year).toBeLessThanOrEqual(LAST_YEAR);
      for (const s of [p.then, p.now]) expect(s.session, p.id).toBe(s.year - 1945);
      expect(canonicalActor(p.actorName)?.slug, p.id).toBe(p.actor);
      expect(TOPIC_IDS).toContain(p.topic);
    }
  });
  it("shows one pair a day and reaches all of them", () => {
    const day = (n: number) => pairOfTheDay(new Date(Date.UTC(2027, 0, 1 + n))).id;
    expect(pairOfTheDay(new Date("2027-01-01T00:10:00Z"))).toBe(pairOfTheDay(new Date("2027-01-01T23:50:00Z")));
    expect(new Set(PAIRS.map((_, i) => day(i))).size).toBe(PAIRS.length);
  });
  it("sends the browser the quotes without the speeches around them", () => {
    expect(JSON.stringify(PAIRS.map(brief))).not.toContain('"before"');
  });
  it("draws a line for every pair", () => {
    const { links, segments } = buildYears(PAIRS.map((p) => ({ id: p.id, from: p.then.year, to: p.now.year })), FIRST_YEAR, LAST_YEAR);
    expect(links).toHaveLength(PAIRS.length);
    expect(segments.map((s) => s.name)).toEqual(["1946", "1950s", "1960s", "1970s", "1980s", "1990s", "2000s", "2010s", "2020s"]);
    expect(JSON.stringify({ links, segments })).not.toMatch(/NaN|null/);
  });
});

describe("map", () => {
  it("knows where every country in Then and now is", () => {
    const spots = place(PAIRS.map((p) => p.actor));
    expect(PAIRS.filter((p) => !spots.has(p.actor)).map((p) => p.actorName)).toEqual([]);
    for (const s of spots.values()) expect(s.x > 0 && s.x < WIDTH && s.y > 0 && s.y < HEIGHT, s.slug).toBe(true);
  });
  it("keeps neighbours apart and skips what has no place", () => {
    const spots = [...place(["israel", "palestine", "nato", "european-union", "atlantis"]).values()];
    expect(spots).toHaveLength(4);
    for (const [i, a] of spots.entries()) for (const b of spots.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(16);
  });
  it("draws lines between two places and back to one", () => {
    const [a, b] = [...place(["iran", "united-states"]).values()];
    expect(arc(a!, b!)).toBe(arc(b!, a!));
    expect(arc(a!, b!, 1)).not.toBe(arc(a!, b!));
    expect(arc(a!, a!) + arc(a!, b!)).not.toContain("NaN");
  });
});
