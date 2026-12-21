import data from "../data/ballot.json";
import { slugify } from "./actors";

// Fifty votes at the UN General Assembly, from the vote records of Bailey, Strezhnev and Voeten
// (doi:10.7910/DVN/LEJUQZ, CC0). Where those have a gap, the votes come from the UN's own meeting records.
// The counts for every question match the UN's. New questions go at the end: links hold a question's position.

/** y: yes, n: no, a: abstain. */
export type Choice = "y" | "n" | "a";
/** `title` is worded as a proposal, so that a yes or no beside it cannot be read the wrong way round. */
export type Question = { id: string; symbol: string; date: string; title: string; question: string; about: string; after: string; yes: number; no: number; abstain: number; group: string };
/** One vote cast: the question's position in the list, and the choice. */
export type Answer = { q: number; choice: Choice };
/** `votes` has one letter per question, with "-" where the country did not vote. */
export type Voter = { slug: string; name: string; votes: string };
export type Match = Voter & { score: number };

export const QUESTIONS: Question[] = data.questions;
export const VOTERS: Voter[] = (data.votes as [string, string][]).map(([name, votes]) => ({ slug: slugify(name), name, votes }));
export const CHOICES: readonly (readonly [Choice, string])[] = [["y", "Yes"], ["n", "No"], ["a", "Abstain"]];
export const CHOICE_NAME: Record<string, string> = { ...Object.fromEntries(CHOICES), "-": "Did not vote" };

/** Countries most people know, roughly by size. They make the headline, are named before others, and win a tie. */
export const WELL_KNOWN = ["India", "China", "United States", "Indonesia", "Pakistan", "Nigeria", "Brazil", "Bangladesh", "Russia", "Ethiopia", "Mexico", "Japan", "Egypt", "Philippines", "DR Congo", "Vietnam", "Iran", "Turkey", "Germany", "Thailand", "United Kingdom", "Tanzania", "France", "South Africa", "Italy", "Kenya", "Myanmar", "Colombia", "South Korea", "Sudan", "Uganda", "Spain", "Algeria", "Iraq", "Argentina", "Afghanistan", "Canada", "Poland", "Morocco", "Ukraine", "Saudi Arabia", "Peru", "Malaysia", "Ghana", "Nepal", "Venezuela", "Australia", "North Korea", "Sri Lanka", "Chile", "Netherlands", "Sweden", "Belgium", "Greece", "Portugal", "United Arab Emirates", "Israel", "Switzerland", "Austria", "Cuba", "Norway", "Finland", "Denmark", "Ireland", "New Zealand", "Singapore", "Jamaica", "Iceland"];
const rankOf = new Map(WELL_KNOWN.map((n, i) => [n, i]));
const fame = (name: string) => rankOf.get(name) ?? WELL_KNOWN.length;
export const byFame = (a: { name: string }, b: { name: string }) => fame(a.name) - fame(b.name) || a.name.localeCompare(b.name);

export const PER_BALLOT = 10;
const PER_GROUP = 2; // so that no ballot is all about one subject
const PER_EASY = 2; // questions nearly every country agreed on say little about who votes alike
const EASY = 0.08;
const isEasy = (q: Question) => (q.no + q.abstain) / (q.yes + q.no + q.abstain) < EASY;

/** Ten questions in random order, mixed across subjects. `first` is asked first when it is given. */
export function draw(random: () => number = Math.random, first?: number): number[] {
  const order = QUESTIONS.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const k = Math.floor(random() * (i + 1));
    [order[i], order[k]] = [order[k]!, order[i]!];
  }
  const start = first !== undefined && QUESTIONS[first] ? first : undefined;
  const taken: number[] = [];
  const groups = new Map<string, number>();
  let easy = 0;
  for (const i of start === undefined ? order : [start, ...order.filter((x) => x !== start)]) {
    const q = QUESTIONS[i]!;
    const inGroup = groups.get(q.group) ?? 0;
    if (taken.length === PER_BALLOT || inGroup === PER_GROUP || (isEasy(q) && easy === PER_EASY)) continue;
    taken.push(i);
    groups.set(q.group, inGroup + 1);
    if (isEasy(q)) easy++;
  }
  return taken;
}

/** The question on the home page. Steps through the list so that neighbours in it never follow each other. */
export const questionOfTheHour = (date = new Date()) => (Math.floor(date.getTime() / 3_600_000) * 17) % QUESTIONS.length;

const two = (n: number) => String(n).padStart(2, "0");
/** A ballot as it stands in an address: two digits and a letter for each vote, such as "07y31n". */
export const encode = (answers: Answer[]) => answers.map((a) => two(a.q) + a.choice).join("");
export const encodeSet = (set: number[]) => set.map(two).join("");

const distinct = (list: number[]) => new Set(list).size === list.length && list.every((q) => q < QUESTIONS.length);

/** Null for anything that is not a full ballot. The first links held twelve letters, for the first twelve questions. */
export function decode(ballot: string): Answer[] | null {
  if (/^[yna]{12}$/.test(ballot)) return [...ballot].map((c, q) => ({ q, choice: c as Choice }));
  if (!new RegExp(`^(\\d\\d[yna]){${PER_BALLOT}}$`).test(ballot)) return null;
  const answers = ballot.match(/.{3}/g)!.map((x) => ({ q: Number(x.slice(0, 2)), choice: x[2] as Choice }));
  return distinct(answers.map((a) => a.q)) ? answers : null;
}

/** The questions someone else answered, so a friend can vote on the same ones. */
export function decodeSet(set: string | null): number[] | null {
  if (!set || !new RegExp(`^(\\d\\d){${PER_BALLOT}}$`).test(set)) return null;
  const list = set.match(/../g)!.map(Number);
  return distinct(list) ? list : null;
}

/** Out of 100. The same vote counts 1, and an abstention against a yes or no counts half. Votes a country missed are left out. */
export function agreement(answers: Answer[], votes: string) {
  const each = answers.flatMap(({ q, choice }) => {
    const v = votes[q]!;
    return v === "-" ? [] : v === choice ? [1] : v === "a" || choice === "a" ? [0.5] : [0];
  });
  return { score: each.length ? Math.round((each.reduce<number>((s, x) => s + x, 0) / each.length) * 100) : 0, counted: each.length };
}

/** The closest country that most people would recognise. The closest of all is always shown beside it. */
export const headline = (all: Match[]) => all.find((m) => rankOf.has(m.name)) ?? all[0]!;

const ENOUGH = 0.7; // with fewer of the votes on record, a match means little

/** Every country that took part in enough of these votes, from most to least alike. */
export function matches(answers: Answer[]): Match[] {
  return VOTERS.flatMap((v) => {
    const { score, counted } = agreement(answers, v.votes);
    return counted >= answers.length * ENOUGH ? [{ ...v, score }] : [];
  }).sort((a, b) => b.score - a.score || byFame(a, b));
}
