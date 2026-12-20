// Rules for comparing documents, shared by the browser and the server.

export type Doc = { name: string; pages: string[] };
export type Passage = { doc: 0 | 1; page: number; quote: string; fact: string };
export type CompareResult = { passages: number; conflicts: { a: Passage; b: Passage; explanation: string }[] };

export const MAX_PAGES = 40;
export const MAX_CHARS = 60_000;

export const size = (d: Doc) => d.pages.reduce((n, p) => n + p.length, 0);

/** Splits plain text into pages of a few paragraphs, so a finding can still be located. */
export function paginate(text: string, perPage = 3000): string[] {
  const pages: string[] = [];
  let page = "";
  for (const para of text.split(/\n\s*\n/)) {
    if (page && page.length + para.length > perPage) {
      pages.push(page);
      page = "";
    }
    page += (page ? "\n\n" : "") + para;
  }
  if (page.trim()) pages.push(page);
  return pages;
}

const squash = (s: string) => s.normalize("NFKC").replace(/[\u2018\u2019\u201c\u201d"']/g, "'").replace(/[\u2010-\u2015]/g, "-").replace(/\s+/g, " ").toLowerCase().trim();

/** The page a quote is really on, or null when the document does not contain it. */
export function locate(doc: Doc, quote: string, guess: number): number | null {
  const q = squash(quote);
  if (q.length < 8) return null;
  if (doc.pages[guess - 1] && squash(doc.pages[guess - 1]!).includes(q)) return guess;
  const i = doc.pages.findIndex((p) => squash(p).includes(q));
  return i < 0 ? null : i + 1;
}

/** Groups pages into parts small enough to read in one go. */
export function parts(doc: Doc, limit = 20_000): { page: number; text: string }[][] {
  const out: { page: number; text: string }[][] = [];
  let part: { page: number; text: string }[] = [];
  let length = 0;
  doc.pages.forEach((text, i) => {
    if (!text.trim()) return;
    if (part.length && length + text.length > limit) {
      out.push(part);
      part = [];
      length = 0;
    }
    part.push({ page: i + 1, text });
    length += text.length;
  });
  if (part.length) out.push(part);
  return out;
}

const cosine = (a: number[], b: number[]) => {
  let [dot, x, y] = [0, 0, 0];
  for (let i = 0; i < a.length; i++) {
    dot += a[i]! * b[i]!;
    x += a[i]! ** 2;
    y += b[i]! ** 2;
  }
  return dot / (Math.sqrt(x * y) || 1);
};

/** The closest pairs across two documents, or within one when there is no second. */
export function closestPairs(passages: Passage[], vectors: number[][], { perPassage = 3, max = 60, min = 0.74 } = {}): [Passage, Passage][] {
  const two = passages.some((p) => p.doc === 1);
  const found = new Map<string, { i: number; j: number; score: number }>();
  passages.forEach((p, i) => {
    passages
      .map((q, j) => ({ j, score: i !== j && (!two || q.doc !== p.doc) && squash(q.quote) !== squash(p.quote) ? cosine(vectors[i]!, vectors[j]!) : -1 }))
      .filter((x) => x.score >= min)
      .sort((x, y) => y.score - x.score)
      .slice(0, perPassage)
      .forEach(({ j, score }) => found.set(`${Math.min(i, j)}-${Math.max(i, j)}`, { i: Math.min(i, j), j: Math.max(i, j), score }));
  });
  return [...found.values()].sort((x, y) => y.score - x.score).slice(0, max).map(({ i, j }) => [passages[i]!, passages[j]!]);
}
