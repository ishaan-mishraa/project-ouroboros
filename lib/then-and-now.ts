import data from "../data/then-and-now.json";
import type { Topic } from "./types";

/** One speech at the UN General Debate. `scanned` keeps the text as the paper record was scanned, when a slip in it was corrected. */
export type Said = { year: number; session: number; answer: string; quote: string; scanned?: string; speaker?: string; as?: string; before?: string; after?: string };
export type Pair = { id: string; actor: string; actorName: string; code: string; topic: Topic; question: string; then: Said; now: Said; between?: string };
/** What the browser needs to list and read a pair, without the surrounding speech. */
export type PairBrief = Pick<Pair, "id" | "actor" | "actorName" | "question" | "then" | "now" | "between">;

export const PAIRS = data as Pair[];
export const FIRST_YEAR = 1946;
export const LAST_YEAR = 2024;

const said = ({ year, session, answer, quote, speaker, as }: Said): Said => ({ year, session, answer, quote, speaker, as });
export const brief = (p: Pair): PairBrief => ({ id: p.id, actor: p.actor, actorName: p.actorName, question: p.question, then: said(p.then), now: said(p.now), between: p.between });

export const getPair = (id: string) => PAIRS.find((p) => p.id === id);
export const pairsOf = (actor: string) => PAIRS.filter((p) => p.actor === actor);

/** The same pair for everyone all day, and a new one tomorrow. Steps through the list so that neighbours in it never follow each other. */
export function pairOfTheDay(date = new Date()): Pair {
  const day = Math.floor(date.getTime() / 86_400_000);
  return PAIRS[(day * 29) % PAIRS.length]!;
}
