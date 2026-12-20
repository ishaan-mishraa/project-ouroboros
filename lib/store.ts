import "server-only";
import { createClient } from "@supabase/supabase-js";
import sample from "@/data/sample.json";
import { fitKind, KINDS, type Claim, type ClaimKind, type Conflict, type Overview, type Run, type Topic } from "./types";

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const PUBLISHABLE = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const options = { auth: { persistSession: false, autoRefreshToken: false } };

/** Read-only client: row level security applies. Null means no database is connected. */
const reader = () => (URL && PUBLISHABLE ? createClient(URL, PUBLISHABLE, options) : null);

/** Full access. Used only by the collector and the statement checker. */
export function writer() {
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!URL || !secret) throw new Error("SUPABASE_SECRET_KEY is not set");
  return createClient(URL, secret, options);
}

export const CLAIM_COLUMNS = "id, actor, actor_name, speaker, topic, kind, claim, quote, headline, url, source, published_at";

export type ClaimRow = {
  id: number; actor: string; actor_name: string; speaker: string | null; topic: string; kind: string; claim: string;
  quote: string | null; headline: string; url: string; source: string; published_at: string;
};

export const toClaim = (r: ClaimRow): Claim => ({
  id: r.id, actor: r.actor, actorName: r.actor_name, speaker: r.speaker, topic: r.topic as Topic, kind: r.kind as ClaimKind,
  claim: r.claim, quote: r.quote, headline: r.headline, url: r.url, source: r.source, publishedAt: r.published_at,
});

type ConflictRow = {
  id: number; confidence: number; explanation: string; a: ClaimRow; b: ClaimRow;
  kind?: string | null; question?: string | null; answer_a?: string | null; answer_b?: string | null;
};

const CONFLICT_COLUMNS = `*,
  a:claims!comparisons_claim_a_fkey(${CLAIM_COLUMNS}),
  b:claims!comparisons_claim_b_fkey(${CLAIM_COLUMNS})`;

/** Shows the earlier claim first. */
function toConflict(r: ConflictRow): Conflict {
  const sides = [{ claim: toClaim(r.a), answer: r.answer_a }, { claim: toClaim(r.b), answer: r.answer_b }];
  const [a, b] = sides.sort((x, y) => x.claim.publishedAt.localeCompare(y.claim.publishedAt)) as [(typeof sides)[0], (typeof sides)[0]];
  const kind = fitKind(r.kind ?? null, a.claim, b.claim);
  return {
    id: r.id, type: KINDS[kind].type, kind, confidence: r.confidence, explanation: r.explanation, a: a.claim, b: b.claim,
    question: r.question || null, answers: a.answer && b.answer ? [a.answer, b.answer] : null,
  };
}

function sampleOverview(): Overview {
  const claims = sample.claims as Claim[];
  const byId = new Map(claims.map((c) => [c.id, c]));
  const conflicts = sample.conflicts.map((c): Conflict => {
    const [a, b] = [byId.get(c.a)!, byId.get(c.b)!];
    const kind = fitKind(c.kind, a, b);
    return { ...c, type: KINDS[kind].type, kind, a, b, answers: c.answers as [string, string] };
  });
  return { claims, conflicts, lastRun: null, sample: true };
}

export const WINDOW_DAYS = 60;

export async function getOverview(): Promise<Overview> {
  const db = reader();
  if (!db) return sampleOverview();
  const since = new Date(Date.now() - WINDOW_DAYS * 86_400_000).toISOString();
  const [claims, conflicts, run] = await Promise.all([
    db.from("claims").select(CLAIM_COLUMNS).gte("published_at", since).order("published_at", { ascending: false }).limit(1000),
    db.from("comparisons").select(CONFLICT_COLUMNS).neq("verdict", "none").gte("created_at", since).order("created_at", { ascending: false }).limit(60),
    db.from("runs").select("finished_at, articles, claims, compared, conflicts").gte("finished_at", since).order("finished_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  const error = claims.error ?? conflicts.error ?? run.error;
  if (error) throw new Error(`Could not read the record: ${error.message}`);
  const r = run.data;
  const lastRun: Run | null = r ? { finishedAt: r.finished_at, articles: r.articles, claims: r.claims, compared: r.compared, conflicts: r.conflicts } : null;
  return {
    claims: (claims.data as ClaimRow[]).map(toClaim),
    conflicts: (conflicts.data as unknown as ConflictRow[]).map(toConflict),
    lastRun,
    sample: false,
  };
}

export async function getActor(slug: string): Promise<{ name: string; claims: Claim[]; conflicts: Conflict[] } | null> {
  const db = reader();
  if (!db) {
    const o = sampleOverview();
    const claims = o.claims.filter((c) => c.actor === slug).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
    return claims[0] ? { name: claims[0].actorName, claims, conflicts: o.conflicts.filter((c) => c.a.actor === slug || c.b.actor === slug) } : null;
  }
  const { data, error } = await db.from("claims").select(CLAIM_COLUMNS).eq("actor", slug).order("published_at", { ascending: false }).limit(200);
  if (error) throw new Error(`Could not read the record: ${error.message}`);
  const claims = (data as ClaimRow[]).map(toClaim);
  if (!claims[0]) return null;
  const ids = claims.map((c) => c.id).join(",");
  const found = await db.from("comparisons").select(CONFLICT_COLUMNS).neq("verdict", "none").or(`claim_a.in.(${ids}),claim_b.in.(${ids})`).order("created_at", { ascending: false }).limit(60);
  if (found.error) throw new Error(`Could not read the record: ${found.error.message}`);
  return { name: claims[0].actorName, claims, conflicts: (found.data as unknown as ConflictRow[]).map(toConflict) };
}

/** One published conflict with every other conflict between the same actors, or null when it is not published. */
export async function getConflict(id: number): Promise<{ conflict: Conflict; related: Conflict[] } | null> {
  const db = reader();
  let all: Conflict[];
  if (!db) all = sampleOverview().conflicts;
  else {
    const one = await db.from("comparisons").select(CONFLICT_COLUMNS).eq("id", id).neq("verdict", "none").maybeSingle();
    if (one.error) throw new Error(`Could not read the record: ${one.error.message}`);
    if (!one.data) return null;
    const found = toConflict(one.data as unknown as ConflictRow);
    all = [found, ...((await getActor(found.a.actor))?.conflicts ?? []).filter((c) => c.id !== id)];
  }
  const conflict = all.find((c) => c.id === id);
  if (!conflict) return null;
  const pair = (c: Conflict) => [c.a.actor, c.b.actor].sort().join("|");
  return { conflict, related: all.filter((c) => c.id !== id && pair(c) === pair(conflict)) };
}

export const PAGE_SIZE = 30;
export type Search = { q: string; actor: string; topic: string; page: number };

/** Searches the whole record, newest first. */
export async function searchClaims({ q, actor, topic, page }: Search): Promise<{ claims: Claim[]; more: boolean }> {
  const from = (page - 1) * PAGE_SIZE;
  const db = reader();
  if (!db) {
    const hits = sampleOverview().claims.filter((c) => (!actor || c.actor === actor) && (!topic || c.topic === topic) && (!q || c.claim.toLowerCase().includes(q.toLowerCase())));
    return { claims: hits.slice(from, from + PAGE_SIZE), more: hits.length > from + PAGE_SIZE };
  }
  let query = db.from("claims").select(CLAIM_COLUMNS).order("published_at", { ascending: false }).order("id", { ascending: false }).range(from, from + PAGE_SIZE);
  if (actor) query = query.eq("actor", actor);
  if (topic) query = query.eq("topic", topic);
  for (const word of q.split(/\s+/).filter(Boolean).slice(0, 6)) query = query.ilike("claim", `%${word.replace(/[\\%_]/g, "\\$&")}%`);
  const { data, error } = await query;
  if (error) throw new Error(`Could not search the record: ${error.message}`);
  const claims = (data as ClaimRow[]).map(toClaim);
  return { claims: claims.slice(0, PAGE_SIZE), more: claims.length > PAGE_SIZE };
}

/** Everyone with at least one recent claim, by name. */
export async function listActors(): Promise<{ slug: string; name: string; claims: number }[]> {
  const { claims } = await getOverview();
  const seen = new Map<string, { slug: string; name: string; claims: number }>();
  for (const c of claims) {
    const a = seen.get(c.actor) ?? { slug: c.actor, name: c.actorName, claims: 0 };
    a.claims++;
    seen.set(c.actor, a);
  }
  return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/** True when the database and both server keys are present, so statements can be checked. */
export const canCheck = () => Boolean(URL && process.env.SUPABASE_SECRET_KEY && process.env.GEMINI_API_KEY);
