import { expect, it } from "vitest";
import { canonicalActor } from "@/lib/actors";
import { agreement, headline, isBallot, matches, QUESTIONS, VOTERS, WELL_KNOWN } from "@/lib/ballot";
import { drift } from "@/lib/drift";
import { voteLikeness } from "@/lib/votes";
import { place } from "@/lib/world";

it("counts every vote as the UN did", () => {
  expect(VOTERS).toHaveLength(193);
  QUESTIONS.forEach((q, i) => {
    const n = (c: string) => VOTERS.filter((v) => v.votes[i] === c).length;
    expect([q.id, n("y"), n("n"), n("a")]).toEqual([q.id, q.yes, q.no, q.abstain]);
    expect(q.question).toMatch(/\?$/);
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

it("matches a country with itself first, and leaves out those that rarely voted", () => {
  const france = VOTERS.find((v) => v.name === "France")!;
  expect(matches(france.votes)[0]).toMatchObject({ name: "France", score: 100 });
  expect(matches("y".repeat(12)).some((m) => m.name === "Venezuela")).toBe(false);
  expect(agreement("yn", "ya")).toEqual({ score: 75, counted: 2 });
  expect(agreement("yn", "y-")).toEqual({ score: 100, counted: 1 });
});

it("puts a country people know in the headline", () => {
  const all = matches("yyyynyyyayay");
  expect(all[0]!.name).toBe("Comoros");
  expect(headline(all).name).toBe("Brazil");
  expect(WELL_KNOWN).toHaveLength(68);
});

it("accepts only complete ballots", () => {
  expect(["yynayynyynay", "yynayynyyna", "yynayynyyna-", "YYNAYYNYYNAY", "../../etc"].map(isBallot)).toEqual([true, false, false, false, false]);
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
