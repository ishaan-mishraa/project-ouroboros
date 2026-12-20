export const MIN_CONFIDENCE = 0.7; // below this a conflict is recorded as "none" and never shown

export type Judgement = { conflict: boolean; confidence: number; explanation: string; kind: string; question: string; answers: [string, string] };
type Judge<Pair> = (pairs: Pair[], doubtful?: boolean) => Promise<(Judgement | null)[]>;

export const isConflict = (j: Judgement | null | undefined) => Boolean(j?.conflict && j.confidence >= MIN_CONFIDENCE);

/** A conflict stands only when two separate readings agree on it. Pairs without a second reading come back as null. */
export async function confirmConflicts<Pair>(pairs: Pair[], judge: Judge<Pair>): Promise<(Judgement | null)[]> {
  const first = await judge(pairs);
  const suspects = first.flatMap((j, i) => (isConflict(j) ? [i] : []));
  if (!suspects.length) return first;
  const second = await judge(suspects.map((i) => pairs[i]!), true);
  const out = [...first];
  suspects.forEach((i, n) => { out[i] = second[n] ?? null; });
  return out;
}
