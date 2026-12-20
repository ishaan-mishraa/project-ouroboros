import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ARCHIVE_DAYS, ARCHIVES } from "./archive";
import { chunk, inParallel } from "./batch";
import { fetchFeeds, interleave, type Article } from "./feeds";
import { pickArticles } from "./gemini";

const MAX_ARTICLES = 80;
const MAX_HEADLINES = 400;
const PICK_BATCH = 100;
const PER_ARCHIVE = 14;

export type Choice = {
  articles: Article[];
  skipped: string[]; // headlines looked at and left out, so they are not looked at again
  finish: () => Promise<void>; // moves the archives on, once the articles are safely read
};

async function unseen(db: SupabaseClient, articles: Article[]): Promise<Set<string>> {
  const known = new Set<string>();
  for (const urls of chunk(articles.map((a) => a.url), 60)) {
    const { data, error } = await db.from("seen_articles").select("url").in("url", urls);
    if (error) throw new Error(error.message);
    data.forEach((r) => known.add(r.url as string));
  }
  return new Set(articles.map((a) => a.url).filter((u) => !known.has(u)));
}

/** Archive pages are judged by what is on record, not by what was once looked at, so a page can be read again. */
async function notOnRecord(db: SupabaseClient, articles: Article[]): Promise<Article[]> {
  if (!articles.length) return [];
  const { data, error } = await db.from("claims").select("url").in("url", articles.map((a) => a.url));
  if (error) throw new Error(error.message);
  const known = new Set(data.map((r) => r.url as string));
  return articles.filter((a) => !known.has(a.url));
}

/** Today's news: every fresh headline is looked at, and only the relevant ones are read. */
async function todaysNews(db: SupabaseClient, notes: string[]) {
  const { groups, failed } = await fetchFeeds();
  if (failed.length) notes.push(`Feeds unavailable: ${failed.join(", ")}`);
  const oldest = new Date(Date.now() - 3 * 86_400_000).toISOString();
  const newest = new Date(Date.now() + 3_600_000).toISOString();
  const recent = groups.map((g) => g.filter((a) => a.publishedAt > oldest && a.publishedAt < newest));
  const fresh = await unseen(db, recent.flat());
  const headlines = interleave(recent.map((g) => g.filter((a) => fresh.has(a.url))), MAX_HEADLINES);

  const picked: Article[] = [];
  const skipped: string[] = [];
  await inParallel(chunk(headlines, PICK_BATCH), 2, async (batch) => {
    try {
      const keep = await pickArticles(batch);
      const kept = new Set(keep.map((a) => a.url));
      picked.push(...keep);
      skipped.push(...batch.map((a) => a.url).filter((u) => !kept.has(u)));
    } catch (e) {
      notes.push(`Picking failed: ${(e as Error).message.slice(0, 200)}`);
    }
  });
  // If the picker is down, reading the newest headlines is still better than reading nothing.
  const pool = picked.length ? picked : headlines;
  const bySource = [...new Set(pool.map((a) => a.source))].map((s) => pool.filter((a) => a.source === s));
  return { articles: interleave(bySource, MAX_ARTICLES), skipped };
}

/** One page of each official archive. A page that fails is tried again on the next run. */
async function pastStatements(db: SupabaseClient, notes: string[]) {
  const limit = new Date(Date.now() - ARCHIVE_DAYS * 86_400_000).toISOString();
  const { data, error } = await db.from("archive_progress").select("source, next_page, done");
  if (error) throw new Error(error.message);
  const progress = new Map(data.map((r) => [r.source as string, { page: r.next_page as number, done: r.done as boolean }]));

  const articles: Article[] = [];
  const moves: { source: string; next_page: number; done: boolean }[] = [];
  await Promise.all(
    ARCHIVES.map(async (archive) => {
      const at = progress.get(archive.id) ?? { page: 1, done: false };
      if (at.done) return;
      try {
        const page = await archive.page(at.page);
        const within = page.filter((a) => a.publishedAt > limit);
        const chosen = (await pickArticles(await notOnRecord(db, within))).slice(0, PER_ARCHIVE);
        for (const a of chosen) if (archive.body) a.summary = await archive.body(a);
        articles.push(...chosen);
        moves.push({ source: archive.id, next_page: at.page + 1, done: within.length < page.length || page.length === 0 });
      } catch (e) {
        notes.push(`Archive ${archive.source}: ${(e as Error).message.slice(0, 200)}`);
      }
    }),
  );
  return { articles, moves };
}

export async function chooseArticles(db: SupabaseClient, notes: string[]): Promise<Choice> {
  const [news, past] = await Promise.all([todaysNews(db, notes), pastStatements(db, notes)]);
  const seen = new Set<string>();
  return {
    articles: [...news.articles, ...past.articles].filter((a) => !seen.has(a.url) && seen.add(a.url)),
    skipped: news.skipped,
    finish: async () => {
      if (!past.moves.length) return;
      const { error } = await db.from("archive_progress").upsert(past.moves, { onConflict: "source" });
      if (error) throw new Error(error.message);
    },
  };
}
