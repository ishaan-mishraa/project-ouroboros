export const TOPICS = {
  "russia-ukraine": "Russia–Ukraine war",
  "middle-east": "Middle East",
  "iran-gulf": "Iran and the Gulf",
  "asia-security": "Asian security",
  "europe-security": "European security",
  "trade-sanctions": "Trade and sanctions",
  nuclear: "Nuclear weapons",
  technology: "Technology and AI",
  climate: "Climate and energy",
  "human-rights": "Human rights and law",
  institutions: "UN and global bodies",
  other: "Other",
} as const;

export type Topic = keyof typeof TOPICS;
export const TOPIC_IDS = Object.keys(TOPICS) as Topic[];

export type ClaimKind = "statement" | "action";

export type Claim = {
  id: number;
  actor: string;
  actorName: string;
  speaker: string | null;
  topic: Topic;
  kind: ClaimKind;
  claim: string;
  quote: string | null;
  headline: string;
  url: string;
  source: string;
  publishedAt: string;
};

/** How a conflict is drawn. reversal: an actor contradicts itself. gap: it does not do as it says. dispute: two actors clash. */
export type ConflictType = "reversal" | "gap" | "dispute";

/** What a conflict is about. The first four are between two actors, the rest within one. */
export const KINDS = {
  facts: { type: "dispute", label: "Two versions", about: "They give different accounts of the same thing." },
  blame: { type: "dispute", label: "Blame", about: "Each holds the other side responsible." },
  demand: { type: "dispute", label: "Standoff", about: "One demands what the other refuses." },
  stance: { type: "dispute", label: "Opposite sides", about: "They want opposite things on the same question." },
  change: { type: "reversal", label: "Change of mind", about: "It now says the opposite of what it said before." },
  shift: { type: "reversal", label: "Shift", about: "Its position has moved a clear step, without turning round." },
  gap: { type: "gap", label: "Says one, does another", about: "Its actions contradict its words." },
  promise: { type: "gap", label: "Missed promise", about: "It did not do what it promised, or not in time." },
} as const satisfies Record<string, { type: ConflictType; label: string; about: string }>;

export type ConflictKind = keyof typeof KINDS;
export const KIND_IDS = Object.keys(KINDS) as ConflictKind[];

export type Conflict = {
  id: number;
  type: ConflictType;
  kind: ConflictKind;
  confidence: number;
  explanation: string;
  question: string | null; // the one question both sides answer
  answers: [string, string] | null; // in the same order as a and b
  a: Claim;
  b: Claim;
};

export type Run = { finishedAt: string; articles: number; claims: number; compared: number; conflicts: number };

export type Overview = { claims: Claim[]; conflicts: Conflict[]; lastRun: Run | null; sample: boolean };

/** Two actors cannot change one mind, and one actor cannot dispute with itself. A kind from the wrong half is put right. */
export function fitKind(kind: string | null, a: Pick<Claim, "actor" | "kind">, b: Pick<Claim, "actor" | "kind">): ConflictKind {
  const known = KIND_IDS.find((k) => k === kind);
  const same = a.actor === b.actor;
  if (known && (KINDS[known].type === "dispute") !== same) return known;
  return same ? (a.kind === b.kind ? "change" : "gap") : "stance";
}
