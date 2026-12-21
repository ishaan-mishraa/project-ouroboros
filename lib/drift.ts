import "server-only";
import data from "@/data/likeness-by-year.json";
import votes from "@/data/un-votes.json";

// How alike two countries voted in each year since 1946, on the same scale and from the same source as lib/votes.ts.

export type Drift = { points: { year: number; value: number }[]; high: { year: number; value: number }; low: { year: number; value: number } };

const NONE = 255;
const span = data.last - data.first + 1;
const position = new Map(votes.actors.map((a, i) => [a, i]));
let bytes: Buffer | undefined;

/** Null when there is too little shared history to draw. Each point is the average of its year and the years on either side. */
export function drift(a: string, b: string): Drift | null {
  const [i, j] = [position.get(a), position.get(b)];
  if (i === undefined || j === undefined || i === j) return null;
  bytes ??= Buffer.from(data.scores, "base64");
  const [lo, hi] = i < j ? [i, j] : [j, i];
  const n = votes.actors.length;
  const from = (lo * n - (lo * (lo + 1)) / 2 + (hi - lo - 1)) * span;
  const raw = [...bytes.subarray(from, from + span)];
  const points = raw.flatMap((v, k) => {
    if (v === NONE) return [];
    const near = raw.slice(Math.max(0, k - 1), k + 2).filter((x) => x !== NONE);
    return [{ year: data.first + k, value: Math.round(near.reduce((s, x) => s + x, 0) / near.length) }];
  });
  if (points.length < 15) return null;
  const pick = (better: (x: number, y: number) => boolean) => points.reduce((best, p) => (better(p.value, best.value) ? p : best));
  return { points, high: pick((x, y) => x > y), low: pick((x, y) => x < y) };
}
