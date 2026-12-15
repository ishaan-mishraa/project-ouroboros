import "server-only";
import { createHash } from "node:crypto";
import { embed, judgePairs } from "./gemini";
import { CLAIM_COLUMNS, toClaim, writer, type ClaimRow } from "./store";
import type { Claim } from "./types";
import { visitorNetwork } from "./visitor";

const PER_VISITOR = 5;
const PER_DAY = 100;

export type CheckResult = { conflicts: { claim: Claim; explanation: string }[]; consistent: Claim[] };

/** Returns null when today's allowance is used up. The statement itself is never stored. */
export async function checkStatement(statement: string, actorName: string, ip: string): Promise<CheckResult | null> {
  const db = writer();
  const visitor = createHash("sha256").update(`${process.env.CRON_SECRET}:${new Date().toISOString().slice(0, 10)}:${visitorNetwork(ip)}`).digest("hex").slice(0, 32);
  const slot = await db.rpc("take_check_slot", { visitor, per_visitor: PER_VISITOR, per_day: PER_DAY });
  if (slot.error) throw new Error(slot.error.message);
  if (!slot.data) return null;

  const [vector] = await embed([statement]);
  const near = await db.rpc("similar_claims", { query_embedding: JSON.stringify(vector), min_similarity: 0.68, max_rows: 8 });
  if (near.error) throw new Error(near.error.message);
  const ids = (near.data as { id: number }[]).map((r) => r.id);
  if (!ids.length) return { conflicts: [], consistent: [] };

  const rows = await db.from("claims").select(CLAIM_COLUMNS).in("id", ids);
  if (rows.error) throw new Error(rows.error.message);
  const byId = new Map((rows.data as ClaimRow[]).map((r) => [r.id, toClaim(r)]));
  const claims = ids.flatMap((id) => byId.get(id) ?? []);

  const side = { actorName: actorName || "unnamed speaker", speaker: null, kind: "statement" as const, claim: statement, source: "visitor", publishedAt: new Date().toISOString() };
  const judged = await judgePairs(claims.map((b) => ({ a: side, b })));
  const result: CheckResult = { conflicts: [], consistent: [] };
  claims.forEach((claim, i) => {
    const j = judged[i];
    if (j?.conflict && j.confidence >= 0.7) result.conflicts.push({ claim, explanation: j.explanation });
    else result.consistent.push(claim);
  });
  return result;
}
