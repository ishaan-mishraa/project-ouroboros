import "server-only";
import { chunk, inParallel } from "./batch";
import { chooseArticles } from "./choose";
import { confirmConflicts, isConflict, type Judgement } from "./confirm";
import { embed, extractClaims, judgePairs, type ExtractedClaim } from "./gemini";
import { CLAIM_COLUMNS, toClaim, writer, type ClaimRow } from "./store";
import { fitKind, KINDS, type Claim } from "./types";

// One run a day on free plans: about 5 calls to pick headlines, 12 to 20 to extract claims,
// 2 to embed them and 15 to 20 to judge them.
const EXTRACT_BATCH = 10;
const MAX_PAIRS = 140;
const JUDGE_BATCH = 10;
const PER_CLAIM = 5;
const REREAD = 30;
const MIN_SIMILARITY = 0.76; // below this, claims share a topic but not a subject

const must = <T,>({ data, error }: { data: T; error: { message: string } | null }) => {
  if (error) throw new Error(error.message);
  return data as NonNullable<T>;
};

type Sides = { a: Claim; b: Claim };

/** How a judged pair is stored. Pairs that do not clash keep only the reason. */
function verdictOf(j: Judgement, { a, b }: Sides) {
  const about = { confidence: j.confidence, explanation: j.explanation };
  if (!isConflict(j)) return { ...about, verdict: "none", kind: null, question: null, answer_a: null, answer_b: null };
  const kind = fitKind(j.kind, a, b);
  return { ...about, verdict: KINDS[kind].type, kind, question: j.question, answer_a: j.answers[0], answer_b: j.answers[1] };
}

const reason = (e: unknown) => (e as Error).message.slice(0, 300);

/** Conflicts found before kinds and questions existed are read again, a few each run, until all have them. */
async function rereadOld(db: ReturnType<typeof writer>, notes: string[]) {
  try {
    const rows = must(
      await db.from("comparisons").select(`id, a:claims!comparisons_claim_a_fkey(${CLAIM_COLUMNS}), b:claims!comparisons_claim_b_fkey(${CLAIM_COLUMNS})`)
        .neq("verdict", "none").is("kind", null).order("id", { ascending: false }).limit(REREAD),
    ) as unknown as { id: number; a: ClaimRow; b: ClaimRow }[];
    for (const batch of chunk(rows, JUDGE_BATCH)) {
      const sides = batch.map((r) => ({ a: toClaim(r.a), b: toClaim(r.b) }));
      const judged = await confirmConflicts(sides, judgePairs);
      for (const [i, r] of batch.entries()) {
        const j = judged[i];
        if (j) must(await db.from("comparisons").update(verdictOf(j, sides[i]!)).eq("id", r.id).select("id"));
      }
    }
  } catch (e) {
    notes.push(`Rereading failed: ${reason(e)}`);
  }
}

export async function collect() {
  const db = writer();
  const run = must(await db.from("runs").insert({}).select("id").single()) as { id: number };
  const stats = { articles: 0, claims: 0, compared: 0, conflicts: 0 };
  const notes: string[] = [];

  try {
    const cutoff = new Date(Date.now() - 3 * 86_400_000).toISOString();
    const { articles, skipped, finish } = await chooseArticles(db, notes);
    stats.articles = articles.length;

    // A failed batch costs its own articles, not the whole run.
    const extracted: ExtractedClaim[] = [];
    const read: string[] = [];
    await inParallel(chunk(articles, EXTRACT_BATCH), 4, async (batch) => {
      try {
        extracted.push(...(await extractClaims(batch)));
        read.push(...batch.map((a) => a.url));
      } catch (e) {
        notes.push(`Extraction failed: ${reason(e)}`);
      }
    });

    // If nothing could be read the run failed, and must not count as an update.
    if (articles.length && !read.length) throw new Error("No article could be read.");

    // Marked only once their claims are safely stored, so a failed run can be repeated.
    const markRead = async () => {
      for (const urls of chunk([...new Set([...read, ...skipped])], 200)) {
        must(await db.from("seen_articles").upsert(urls.map((url) => ({ url })), { onConflict: "url", ignoreDuplicates: true }).select("url"));
      }
      if (read.length === articles.length) await finish();
    };
    if (!extracted.length) await markRead();

    if (extracted.length) {
      const vectors = await embed(extracted.map((c) => c.claim));
      const inserted = must(
        await db
          .from("claims")
          .upsert(
            extracted.map((c, i) => ({
              actor: c.actor, actor_name: c.actorName, speaker: c.speaker, topic: c.topic, kind: c.kind, claim: c.claim, quote: c.quote,
              headline: c.headline, url: c.url, source: c.source, published_at: c.publishedAt, embedding: JSON.stringify(vectors[i]),
            })),
            { onConflict: "url,actor,claim", ignoreDuplicates: true },
          )
          .select("id"),
      ) as { id: number }[];
      stats.claims = inserted.length;
      await markRead();

      // Recent claims, not only new ones, so pairs missed while the model was busy get another try.
      const recentClaims = must(await db.from("claims").select("id").gte("created_at", cutoff).order("id", { ascending: false }).limit(500)) as { id: number }[];
      const pairs = must(
        await db.rpc("candidate_pairs", { new_ids: recentClaims.map((r) => r.id), min_similarity: MIN_SIMILARITY, per_claim: PER_CLAIM, max_pairs: MAX_PAIRS }),
      ) as { claim_a: number; claim_b: number; similarity: number }[];

      const ids = [...new Set(pairs.flatMap((p) => [p.claim_a, p.claim_b]))];
      const rows = ids.length ? (must(await db.from("claims").select(CLAIM_COLUMNS).in("id", ids)) as ClaimRow[]) : [];
      const byId = new Map(rows.map((r) => [r.id, toClaim(r)]));

      await inParallel(chunk(pairs, JUDGE_BATCH), 3, async (batch) => {
        try {
          const sides = batch.map((p) => ({ a: byId.get(p.claim_a)!, b: byId.get(p.claim_b)! }));
          const judged = await confirmConflicts(sides, judgePairs);
          const verdicts = batch.flatMap((p, i) => {
            const j = judged[i];
            const s = sides[i];
            if (!j || !s) return [];
            return [{ claim_a: p.claim_a, claim_b: p.claim_b, similarity: p.similarity, ...verdictOf(j, s) }];
          });
          must(await db.from("comparisons").upsert(verdicts, { onConflict: "claim_a,claim_b", ignoreDuplicates: true }).select("id"));
          stats.compared += verdicts.length;
          stats.conflicts += verdicts.filter((v) => v.verdict !== "none").length;
        } catch (e) {
          notes.push(`Judging failed: ${reason(e)}`);
        }
      });
    }
    await rereadOld(db, notes);
    const pruned = await db.rpc("prune_old_rows");
    if (pruned.error) throw new Error(pruned.error.message);
  } catch (e) {
    notes.push((e as Error).message);
    await db.from("runs").update({ ...stats, error: notes.join(" | ").slice(0, 2000) }).eq("id", run.id);
    throw e;
  }

  await db.from("runs").update({ ...stats, finished_at: new Date().toISOString(), error: notes.join(" | ").slice(0, 2000) || null }).eq("id", run.id);
  return { ...stats, notes };
}
