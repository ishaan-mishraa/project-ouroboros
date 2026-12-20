export type LabelSide = { actor: string; speaker: string | null; kind: string; claim: string; source: string; date: string };
export type Pair = { id: string; model: boolean; a: LabelSide; b: LabelSide };
export type Labels = Record<string, boolean>;

/** Counts how often the model and the person agree. Unlabelled pairs are left out. */
export function score(pairs: Pair[], labels: Labels) {
  const s = { labelled: 0, hit: 0, falseAlarm: 0, missed: 0, quiet: 0 };
  for (const p of pairs) {
    const truth = labels[p.id];
    if (truth === undefined) continue;
    s.labelled++;
    s[p.model ? (truth ? "hit" : "falseAlarm") : truth ? "missed" : "quiet"]++;
  }
  return s;
}
