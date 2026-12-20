import data from "@/data/un-votes.json";
import { withThe } from "./format";
import type { Conflict } from "./types";

// How alike two countries voted at the UN General Assembly: 100 is always alike, and an
// abstention against a yes or no counts as half. Source: Bailey, Strezhnev and Voeten,
// "United Nations General Assembly Voting Data", Harvard Dataverse, CC0.

export const VOTE_YEAR = data.year;
const position = new Map(data.actors.map((a, i) => [a, i]));

export function voteLikeness(a: string, b: string): number | null {
  const [i, j] = [position.get(a), position.get(b)];
  if (i === undefined || j === undefined || i === j) return null;
  const [lo, hi] = i < j ? [i, j] : [j, i];
  const n = data.actors.length;
  const value = data.likeness[lo * n - (lo * (lo + 1)) / 2 + (hi - lo - 1)];
  return value === undefined || value < 0 ? null : value;
}

/** One plain sentence of context for a dispute between two countries, or null. */
export function voteLine(c: Conflict): string | null {
  if (c.type !== "dispute") return null;
  const n = voteLikeness(c.a.actor, c.b.actor);
  return n === null ? null : `At the UN in ${VOTE_YEAR}, the votes of ${withThe(c.a.actorName)} and ${withThe(c.b.actorName)} matched ${n}%.`;
}
