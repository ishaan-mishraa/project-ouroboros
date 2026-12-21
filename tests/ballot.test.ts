import { expect, it } from "vitest";
import { canonicalActor } from "@/lib/actors";
import { agreement, decode, decodeSet, draw, encode, encodeSet, headline, matches, PER_BALLOT, QUESTIONS, VOTERS, WELL_KNOWN, type Answer } from "@/lib/ballot";
import { drift } from "@/lib/drift";
import { voteLikeness } from "@/lib/votes";
import { place } from "@/lib/world";

it("counts every vote as the UN did", () => {
  expect(VOTERS).toHaveLength(193);
  QUESTIONS.forEach((q, i) => {
    const n = (c: string) => VOTERS.filter((v) => v.votes[i] === c).length;
    expect([q.id, n("y"), n("n"), n("a")]).toEqual([q.id, q.yes, q.no, q.abstain]);
    expect(q.question).toMatch(/\?$/);
    expect(q.title.length, q.title).toBeLessThanOrEqual(28); // one line on the photo
  });
  for (const v of VOTERS) expect(v.votes, v.name).toMatch(new RegExp(`^[yna-]{${QUESTIONS.length}}$`));
});

it("records votes that are well known", () => {
  const vote = (name: string, id: string) => VOTERS.find((v) => v.name === name)!.votes[QUESTIONS.findIndex((q) => q.id === id)];
  expect([vote("India", "ukraine"), vote("Russia", "ukraine"), vote("Ukraine", "ukraine")]).toEqual(["a", "n", "y"]);
  expect([vote("United States", "cuba"), vote("United States", "gaza"), vote("United Kingdom", "chagos")]).toEqual(["n", "n", "n"]);
});

it("knows every voter by the site's own name and place", () => {
  for (const v of VOTERS) expect(canonicalActor(v.name), v.name).toEqual({ slug: v.slug, name: v.name });
  const spots = place(VOTERS.map((v) => v.slug));
  expect(VOTERS.filter((v) => !spots.has(v.slug)).map((v) => v.name)).toEqual([]);
  const names = new Set(VOTERS.map((v) => v.name));
  expect(WELL_KNOWN.filter((n) => !names.has(n))).toEqual([]);
});

/** A repeatable stand-in for Math.random. */
function dice(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}
const all = (choices: string): Answer[] => [...choices].map((c, q) => ({ q, choice: c as Answer["choice"] }));

it("matches a country with itself first, and leaves out those that rarely voted", () => {
  const france = VOTERS.find((v) => v.name === "France")!;
  const own = QUESTIONS.flatMap((_, q) => (france.votes[q] === "-" ? [] : [{ q, choice: france.votes[q] as Answer["choice"] }]));
  expect(matches(own)[0]).toMatchObject({ name: "France", score: 100 });
  expect(matches(all("y".repeat(12))).some((m) => m.name === "Venezuela")).toBe(false);
  expect(agreement(all("yn"), "ya")).toEqual({ score: 75, counted: 2 });
  expect(agreement(all("yn"), "y-")).toEqual({ score: 100, counted: 1 });
});

it("puts a country people know in the headline", () => {
  const ranked = matches(decode("yyyynyyyayay")!);
  expect(ranked[0]!.name).toBe("Comoros");
  expect(headline(ranked).name).toBe("Brazil");
  expect(WELL_KNOWN).toHaveLength(68);
});

it("draws ten different, mixed questions, and hardly ever the same ten", () => {
  const sets = Array.from({ length: 2000 }, (_, i) => draw(dice(i * 7919 + 1)));
  for (const s of sets) {
    expect(s).toHaveLength(PER_BALLOT);
    expect(new Set(s).size).toBe(PER_BALLOT);
    const groups = Object.values(Object.groupBy(s, (q) => QUESTIONS[q]!.group));
    expect(Math.max(...groups.map((g) => g!.length))).toBeLessThanOrEqual(2);
    expect(s.filter((q) => QUESTIONS[q]!.no + QUESTIONS[q]!.abstain < 14).length).toBeLessThanOrEqual(2);
  }
  expect(new Set(sets.map((s) => [...s].sort((a, b) => a - b).join())).size).toBeGreaterThan(1995);
  expect(new Set(sets.flat()).size).toBe(QUESTIONS.length); // every question gets its turn
  expect(draw(dice(5), 23)[0]).toBe(23);
  expect(draw(dice(5), 999)).toHaveLength(PER_BALLOT);
});

it("always has enough countries to compare with", () => {
  for (let i = 0; i < 300; i++) {
    const random = dice(i * 104729 + 3);
    const ranked = matches(draw(random).map((q) => ({ q, choice: "yna"[Math.floor(random() * 3)] as Answer["choice"] })));
    expect(ranked.length).toBeGreaterThan(140);
    expect(WELL_KNOWN).toContain(headline(ranked).name);
  }
});

it("reads back its own links, the first links, and nothing else", () => {
  const set = draw(dice(42));
  const answers = set.map((q, i) => ({ q, choice: "yna"[i % 3] as Answer["choice"] }));
  expect(decode(encode(answers))).toEqual(answers);
  expect(decodeSet(encodeSet(set))).toEqual(set);
  expect(decode("yynayynyynay")).toHaveLength(12);
  for (const bad of ["", "zzz", "yynayynyyna", "01y".repeat(10), "99y01y02y03y04y05y06y07y08y09y", encode(answers).slice(3), `${encode(answers)}01y`, "../../etc"]) expect(decode(bad), bad).toBeNull();
  for (const bad of [null, "", "0101010101010101010101", "01".repeat(10), "ab".repeat(10)]) expect(decodeSet(bad)).toBeNull();
});

it("follows two countries through the years", () => {
  const usRussia = drift("united-states", "russia")!;
  expect(usRussia).toEqual(drift("russia", "united-states"));
  expect(usRussia.points[0]!.year).toBe(1946);
  expect(usRussia.points.at(-1)!.year).toBe(2024);
  expect(Math.abs(usRussia.points.at(-1)!.value - voteLikeness("united-states", "russia")!)).toBeLessThan(12);
  expect(drift("india", "european-union")).toBeNull();
  expect(voteLikeness("trinidad-and-tobago", "india")).not.toBeNull();
});
