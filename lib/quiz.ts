import { ACTOR_ALIASES } from "./actors";
import type { Claim } from "./types";

// "Who said it?" hides every name that gives the answer away.

export type Question = { id: number; text: string; answer: string; options: string[]; speaker: string | null; source: string; url: string; date: string };

const IRREGULAR: Record<string, string[]> = {
  "United States": ["American", "Americans", "Trump", "Trump's"], "United Kingdom": ["British", "Briton", "Britons"], France: ["French"], Netherlands: ["Dutch"],
  Germany: ["German", "Germans"], Turkey: ["Turkish", "Turks", "Türkiye"], Spain: ["Spanish"], Poland: ["Polish"], Greece: ["Greek"], Denmark: ["Danish"], Sweden: ["Swedish"],
  Switzerland: ["Swiss"], Philippines: ["Filipino", "Philippine"], China: ["Chinese"], Ireland: ["Irish"], "European Union": ["European", "Europe"], "North Korea": ["Korean", "Korea"], "South Korea": ["Korean", "Korea"],
};
const BLANK = "_____";
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const TITLES = "President|Prime Minister|Foreign Minister|Defence Minister|Minister|King|Secretary of State|Ambassador|spokesperson|officials?";

/** The claim with the actor and the speaker blanked out, or null when too little is left to go on. */
export function hideActor(c: Pick<Claim, "claim" | "actorName" | "speaker">): string | null {
  const names = [c.actorName, ...(ACTOR_ALIASES[c.actorName] ?? []), ...(IRREGULAR[c.actorName] ?? []), ...(c.speaker ? [c.speaker, ...c.speaker.split(/\s+/).filter((w) => w.length > 2)] : [])];
  const pattern = (list: string[]) => list.sort((x, y) => y.length - x.length).map((w) => escape(w).replace(/ /g, "[ .]+")).join("|");
  // "US" is a country and "us" is not, so initials must be in capitals.
  const initials = names.filter((n) => n.length > 1 && n.length <= 3).map((n) => n.toUpperCase());
  // "Russia" also covers Russian, Russians and Russia's.
  const stem = c.actorName.includes(" ") ? [] : [`${escape(c.actorName.replace(/[aey]$/, ""))}\\p{L}*`];
  const hide = (text: string, inner: string, flags: string) => (inner ? text.replace(new RegExp(`(?<!\\p{L})(?:[Tt]he )?(?:${inner})(?:['’]s?)?(?!\\p{L})`, flags), BLANK) : text);

  let hidden = c.claim.replace(/\bU\.S\.(?=\W|$)/g, "US").replace(/\bU\.K\.(?=\W|$)/g, "UK");
  hidden = hide(hidden, [pattern(names.filter((n) => n.length > 3)), ...stem].filter(Boolean).join("|"), "giu");
  hidden = hide(hidden, initials.join("|"), "gu");
  hidden = hidden.replace(new RegExp(`${BLANK}(?:[\\s,]+(?:${TITLES}|and)?\\s*${BLANK})+`, "g"), BLANK).replace(new RegExp(`(?:${TITLES}) ${BLANK}`, "g"), BLANK);

  const rest = hidden.replaceAll(BLANK, " ").replace(/[^\p{L}]+/gu, " ").trim();
  return rest.split(" ").length >= 6 && hidden.split(BLANK).length <= 4 ? hidden : null;
}

/** Builds questions whose wrong options are never named in the claim, so nothing can be ruled out for free. */
export function buildQuestions(claims: Claim[], want: number, random: () => number = Math.random): Question[] {
  const shuffle = <T,>(xs: T[]) => xs.map((x) => [random(), x] as const).sort((a, b) => a[0] - b[0]).map(([, x]) => x);
  const counts = new Map<string, number>();
  for (const c of claims) counts.set(c.actorName, (counts.get(c.actorName) ?? 0) + 1);
  const known = [...counts].filter(([, n]) => n >= 3).map(([name]) => name);
  const out: Question[] = [];
  const used = new Map<string, number>();
  for (const c of shuffle(claims)) {
    if (out.length >= want) break;
    if (c.kind !== "statement" || !known.includes(c.actorName) || (used.get(c.actorName) ?? 0) >= Math.ceil(want / 5)) continue;
    const text = hideActor(c);
    const others = shuffle(known.filter((n) => n !== c.actorName && !hideActor({ claim: `${c.claim} and these words make it long enough`, actorName: n, speaker: null })?.includes(BLANK)));
    if (!text || others.length < 3) continue;
    used.set(c.actorName, (used.get(c.actorName) ?? 0) + 1);
    out.push({ id: c.id, text, answer: c.actorName, options: shuffle([c.actorName, ...others.slice(0, 3)]), speaker: c.speaker, source: c.source, url: c.url, date: c.publishedAt });
  }
  return out;
}
