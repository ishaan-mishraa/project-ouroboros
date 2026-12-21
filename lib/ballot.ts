import data from "../data/ballot.json";
import { slugify } from "./actors";

// Twelve votes at the UN General Assembly. Ten come from the vote records of Bailey, Strezhnev and Voeten
// (doi:10.7910/DVN/LEJUQZ, CC0), Ukraine and Chagos from the official meeting records A/ES-11/PV.5 and A/73/PV.83.
// The counts for every question match the UN's own.

/** y: yes, n: no, a: abstain. */
export type Choice = "y" | "n" | "a";
export type Question = { id: string; symbol: string; date: string; title: string; question: string; about: string; after: string; yes: number; no: number; abstain: number };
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

export const isBallot = (s: string) => new RegExp(`^[yna]{${QUESTIONS.length}}$`).test(s);

/** Out of 100. The same vote counts 1, and an abstention against a yes or no counts half. Votes a country missed are left out. */
export function agreement(ballot: string, votes: string) {
  const each = [...votes].flatMap((v, i) => (v === "-" ? [] : v === ballot[i] ? [1] : v === "a" || ballot[i] === "a" ? [0.5] : [0]));
  return { score: each.length ? Math.round((each.reduce<number>((s, x) => s + x, 0) / each.length) * 100) : 0, counted: each.length };
}

/** The closest country that most people would recognise. The closest of all is always shown beside it. */
export const headline = (all: Match[]) => all.find((m) => rankOf.has(m.name)) ?? all[0]!;

const ENOUGH = 9; // with fewer votes on record, a match means little

/** Every country, from most to least alike. */
export function matches(ballot: string): Match[] {
  return VOTERS.flatMap((v) => {
    const { score, counted } = agreement(ballot, v.votes);
    return counted >= ENOUGH ? [{ ...v, score }] : [];
  }).sort((a, b) => b.score - a.score || byFame(a, b));
}
