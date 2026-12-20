import type { Article } from "./feeds";

export const OFFICIAL = new Set(["UK Foreign Office", "White House", "Kremlin", "EU Council"]);

type Read<C> = (articles: Article[]) => Promise<{ article: number; claims: C[] }[]>;

/**
 * Reads a batch and checks that every article got an answer. Articles that were passed over, and
 * official statements that came back empty, are read once more on their own.
 */
export async function readAll<C>(articles: Article[], read: Read<C>): Promise<{ article: Article; claim: C }[]> {
  const found = new Map<number, C[]>();
  const take = (answers: { article: number; claims: C[] }[], index: (i: number) => number | undefined) => {
    for (const a of answers) {
      const i = index(a.article);
      if (i !== undefined && articles[i] && (a.claims.length || !found.has(i))) found.set(i, a.claims);
    }
  };
  take(await read(articles), (i) => i);
  const again = articles.flatMap((a, i) => (!found.has(i) || (OFFICIAL.has(a.source) && !found.get(i)!.length) ? [i] : []));
  if (again.length) take(await read(again.map((i) => articles[i]!)), (i) => again[i]);
  return [...found].sort(([a], [b]) => a - b).flatMap(([i, claims]) => claims.slice(0, 2).map((claim) => ({ article: articles[i]!, claim })));
}
