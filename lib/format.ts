import type { Conflict, ConflictType } from "./types";

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const time = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "UTC" });

export const formatDay = (iso: string) => day.format(new Date(iso));
export const formatTime = (iso: string) => `${time.format(new Date(iso))} UTC`;
export const count = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-GB")} ${n === 1 ? one : many}`;

export const TYPE_LABEL: Record<ConflictType, string> = { reversal: "Reversals", gap: "Say–do gaps", dispute: "Disputes" };

const THE = /^(United|European|International|World|African|Arab) /;
const name = (s: string, start = false) => (THE.test(s) ? `${start ? "The" : "the"} ${s}` : s);

export const withThe = (s: string) => name(s);

export function conflictTitle(c: Conflict) {
  const a = name(c.a.actorName, true);
  if (c.type === "reversal") return `${a} contradicts itself`;
  if (c.type === "gap") return `${a} says one thing and does another`;
  return `${a} and ${name(c.b.actorName)} disagree`;
}

const SHORT: Record<string, string> = {
  "International Criminal Court": "ICC", "International Court of Justice": "ICJ", "International Atomic Energy Agency": "IAEA",
  "World Health Organization": "WHO", "World Trade Organization": "WTO", "International Monetary Fund": "IMF", "United Arab Emirates": "UAE",
};

/** Names beside the ring have little room. */
export const shortName = (s: string) => SHORT[s] ?? (s.length > 20 ? `${s.slice(0, 18).trimEnd()}…` : s);
