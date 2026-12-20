import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { vector } from "@electric-sql/pglite-pgvector";
import { beforeAll, describe, expect, it } from "vitest";

// Runs the real migration in an in-memory Postgres with pgvector.
let db: PGlite;
// Each topic gets its own two directions, so tests do not see each other's claims. "t9b" shares them with "t9".
const vec = (topic: string, x: number, y: number) => {
  const v = Array<number>(768).fill(0);
  const at = parseInt(topic.slice(1)) * 2;
  [v[at], v[at + 1]] = [x, y];
  return JSON.stringify(v);
};
const add = async (actor: string, topic: string, x: number, y: number, url = `${actor}-${Math.random()}`, published = "now()", kind = "statement") =>
  (await db.query<{ id: number }>(
    `insert into claims (actor, actor_name, topic, kind, claim, headline, url, source, published_at, embedding)
     values ($1, $1, $2, '${kind}', 'c', 'h', $3, 's', ${published}, $4) returning id`, [actor, topic, url, vec(topic, x, y)])).rows[0]!.id;
const pairs = async (ids: number[], max = 40) =>
  (await db.query<{ claim_a: number; claim_b: number }>("select * from candidate_pairs($1, 0.7, 4, $2)", [ids, max])).rows.map((r) => [r.claim_a, r.claim_b]);

beforeAll(async () => {
  db = new PGlite({ extensions: { vector } });
  await db.exec("create schema extensions; create role anon; create role authenticated; create role service_role bypassrls; grant usage on schema public to anon, service_role; grant usage on schema extensions to anon, service_role;");
  await db.exec("set search_path = public, extensions");
  for (const file of readdirSync("supabase/migrations").sort()) await db.exec(readFileSync(`supabase/migrations/${file}`, "utf8"));
});

describe("candidate_pairs", () => {
  it("pairs close claims on one topic and never repeats a judged pair", async () => {
    const a = await add("russia", "t1", 1, 0);
    const b = await add("russia", "t1", 1, 0.1, "earlier", "now() - interval '5 days'");
    const c = await add("uk", "t1", 1, 0.05);
    await add("uk", "t1", 0, 1); // far in meaning
    await add("uk", "t1b", 1, 1.3); // another topic, and not close enough for that
    expect(await pairs([a])).toEqual([[a, b], [a, c]]);
    expect(await pairs([a, b, c])).toHaveLength(3); // no duplicates when both sides are new
    expect(await pairs([a], 1)).toEqual([[a, b]]);
    await db.query("insert into comparisons (claim_a, claim_b, similarity, verdict, confidence, explanation) values ($1, $2, 0.9, 'none', 0.9, '')", [a, b]);
    expect(await pairs([a])).toEqual([[a, c]]);
  });
  it("puts a close dispute ahead of a looser self-comparison", async () => {
    const a = await add("us", "t5", 1, 0);
    const own = await add("us", "t5", 1, 0.5, "u5", "now() - interval '5 days'");
    const dispute = await add("uk", "t5", 1, 0.05);
    expect(await pairs([a])).toEqual([[a, dispute], [a, own]]);
  });
  it("looks across topics only for claims that are very close", async () => {
    const a = await add("ca", "t9", 1, 0);
    const twin = await add("cb", "t9b", 1, 0.1);
    await add("cc", "t9b", 1, 0.93); // close enough inside one topic, not across two
    expect(await pairs([a])).toEqual([[a, twin]]);
  });
  it("needs a statement on at least one side", async () => {
    const strike = await add("x", "t6", 1, 0, "u1", "now()", "action");
    const swap = await add("y", "t6", 1, 0, "u2", "now()", "action");
    expect(await pairs([strike, swap])).toEqual([]);
    const denial = await add("z", "t6", 1, 0, "u3");
    expect(await pairs([denial])).toEqual([[strike, denial], [swap, denial]]);
  });
  it("compares an actor with itself only across two days or more", async () => {
    const today = await add("iran", "t3", 1, 0);
    await add("iran", "t3", 1, 0, "other outlet", "now() - interval '1 day'");
    expect(await pairs([today])).toEqual([]);
    const lastWeek = await add("iran", "t3", 1, 0, "last week", "now() - interval '7 days'");
    expect(await pairs([today])).toEqual([[today, lastWeek]]);
    const rival = await add("us", "t3", 1, 0, "same day");
    expect(await pairs([rival])).toHaveLength(3); // disputes can happen on the same day
  });
});

it("take_check_slot stops at the visitor limit and at the site limit", async () => {
  const take = async (who: string) => (await db.query<{ ok: boolean }>("select take_check_slot($1, 2, 3) as ok", [who])).rows[0]!.ok;
  expect([await take("v1"), await take("v1"), await take("v1")]).toEqual([true, true, false]);
  expect([await take("v2"), await take("v2")]).toEqual([true, false]);

  // Once the day is used up, new visitors leave nothing behind.
  for (let i = 0; i < 50; i++) expect(await take(`flood-${i}`)).toBe(false);
  expect((await db.query<{ n: number }>("select count(*)::int as n from check_usage")).rows[0]!.n).toBe(3);
});

it("take_slot keeps each feature's allowance apart and writes nothing once it is gone", async () => {
  const take = async (kind: string, who: string) => (await db.query<{ ok: boolean }>("select take_slot($1, $2, 2, 3) as ok", [kind, who])).rows[0]!.ok;
  expect([await take("report", "v"), await take("report", "v"), await take("report", "v")]).toEqual([true, true, false]);
  expect([await take("report", "w"), await take("report", "w")]).toEqual([true, false]); // the day's total is used up
  expect(await take("check", "v")).toBe(true);
  for (let i = 0; i < 30; i++) expect(await take("report", `flood-${i}`)).toBe(false);
  expect((await db.query<{ n: number }>("select count(*)::int as n from check_usage where bucket like 'report:%'")).rows[0]!.n).toBe(3);
});

it("compares with claims up to a year old, and no older", async () => {
  const today = await add("a1", "t7", 1, 0);
  const spring = await add("a2", "t7", 1, 0, "spring", "now() - interval '300 days'");
  await add("a3", "t7", 1, 0, "older", "now() - interval '500 days'");
  expect(await pairs([today])).toEqual([[today, spring]]);
  expect(await pairs([spring])).toContainEqual([today, spring]); // an archive claim read today finds today's news
});

it("reports belong to a conflict and take only a known reason", async () => {
  const [a, b] = [await add("r1", "t8", 1, 0), await add("r2", "t8", 1, 0)];
  const c = (await db.query<{ id: number }>("insert into comparisons (claim_a, claim_b, similarity, verdict, confidence, explanation) values ($1, $2, 0.9, 'dispute', 0.9, '') returning id", [a, b])).rows[0]!.id;
  await db.query("insert into reports (comparison, reason) values ($1, 'misread')", [c]);
  await expect(db.query("insert into reports (comparison, reason) values ($1, 'anything else')", [c])).rejects.toThrow(/check constraint/);
  await db.query("delete from comparisons where id = $1", [c]);
  expect((await db.query("select 1 from reports")).rows).toEqual([]);
});

it("keeps what a conflict is about, and refuses kinds it does not know", async () => {
  const [a, b] = [await add("k1", "t11", -1, 0), await add("k2", "t11", -1, 0)];
  const put = (kind: string) => db.query("insert into comparisons (claim_a, claim_b, similarity, verdict, confidence, explanation, kind, question, answer_a, answer_b) values ($1, $2, 0.9, 'dispute', 0.9, '', $3, 'Who fired first?', 'They did', 'We did not')", [a, b, kind]);
  await expect(put("quarrel")).rejects.toThrow(/check constraint/);
  await put("facts");
  expect((await db.query("select kind, question, answer_b from comparisons where claim_a = $1", [a])).rows).toEqual([{ kind: "facts", question: "Who fired first?", answer_b: "We did not" }]);
});

it("prune_old_rows keeps old claims that are part of a conflict", async () => {
  const old = "now() - interval '2 years'";
  const [a, b, c] = [await add("x", "t4", 1, 0, "o1", old), await add("y", "t4", 1, 0, "o2", old), await add("z", "t4", 1, 0, "o3", old)];
  await db.query("insert into comparisons (claim_a, claim_b, similarity, verdict, confidence, explanation) values ($1, $2, 0.9, 'dispute', 0.9, '')", [a, b]);
  await db.query("select prune_old_rows()");
  const left = (await db.query<{ id: number }>("select id from claims where id = any($1) order by id", [[a, b, c]])).rows.map((r) => r.id);
  expect(left).toEqual([a, b]);
});

describe("public key", () => {
  const as = async (role: string, sql: string) => {
    await db.exec(`set role ${role}`);
    try { return await db.query(sql); } finally { await db.exec("reset role"); }
  };
  it("reads claims and conflicts only", async () => {
    expect((await as("anon", "select id, claim from claims")).rows.length).toBeGreaterThan(0);
    expect((await as("anon", "select verdict from comparisons where verdict = 'none'")).rows).toEqual([]);
  });
  it.each([
    "select embedding from claims", "select error from runs", "select * from check_usage", "select * from seen_articles",
    "delete from claims", "insert into runs default values", "select take_check_slot('a', 1, 1)", "select prune_old_rows()",
    "select * from candidate_pairs('{1}', 0, 1, 1)",
    "select * from reports", "insert into reports (comparison, reason) values (1, 'misread')", "select * from archive_progress", "select take_slot('check', 'a', 1, 1)",
  ])("cannot run: %s", async (sql) => { await expect(as("anon", sql)).rejects.toThrow(/permission denied/); });
  it("lets the server role write", async () => {
    await expect(as("service_role", "insert into runs default values")).resolves.toBeDefined();
    await expect(as("service_role", "select * from candidate_pairs('{1}', 0, 1, 1)")).resolves.toBeDefined();
  });
});
