import "server-only";
import { canonicalActor } from "./actors";
import { confirmConflicts, isConflict } from "./confirm";
import { embed, judgePairs } from "./gemini";
import { CLAIM_COLUMNS, toClaim, writer, type ClaimRow } from "./store";
import { takeSlot } from "./slots";
import type { Claim } from "./types";

export type CheckResult = { conflicts: { claim: Claim; explanation: string; question: string }[]; consistent: Claim[] };

/** Returns null when today's allowance is used up. The statement itself is never stored. */
export async function checkStatement(statement: string, actorName: string, ip: string): Promise<CheckResult | null> {
  if (!(await takeSlot("check", ip))) return null;
  const db = writer();
  const [vector] = await embed([statement]);
  const near = await db.rpc("similar_claims", { query_embedding: JSON.stringify(vector), min_similarity: 0.68, max_rows: 8 });
  if (near.error) throw new Error(near.error.message);
  const ids = (near.data as { id: number }[]).map((r) => r.id);
  if (!ids.length) return { conflicts: [], consistent: [] };

  const rows = await db.from("claims").select(CLAIM_COLUMNS).in("id", ids);
  if (rows.error) throw new Error(rows.error.message);
  const byId = new Map((rows.data as ClaimRow[]).map((r) => [r.id, toClaim(r)]));
  const claims = ids.flatMap((id) => byId.get(id) ?? []);

  const side = { actor: canonicalActor(actorName)?.slug ?? "visitor", actorName: actorName || "unnamed speaker", speaker: null, kind: "statement" as const, claim: statement, source: "visitor", publishedAt: new Date().toISOString() };
  const judged = await confirmConflicts(claims.map((b) => ({ a: side, b })), judgePairs);
  const result: CheckResult = { conflicts: [], consistent: [] };
  claims.forEach((claim, i) => {
    const j = judged[i];
    if (j && isConflict(j)) result.conflicts.push({ claim, explanation: j.explanation, question: j.question });
    else result.consistent.push(claim);
  });
  return result;
}
