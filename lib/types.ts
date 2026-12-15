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

/** reversal: an actor contradicts itself. gap: its actions contradict its words. dispute: two actors clash. */
export type ConflictType = "reversal" | "gap" | "dispute";

export type Conflict = {
  id: number;
  type: ConflictType;
  confidence: number;
  explanation: string;
  a: Claim;
  b: Claim;
};

export type Run = { finishedAt: string; articles: number; claims: number; compared: number; conflicts: number };

export type Overview = { claims: Claim[]; conflicts: Conflict[]; lastRun: Run | null; sample: boolean };

export function conflictType(a: Pick<Claim, "actor" | "kind">, b: Pick<Claim, "actor" | "kind">): ConflictType {
  if (a.actor !== b.actor) return "dispute";
  return a.kind === b.kind ? "reversal" : "gap";
}
