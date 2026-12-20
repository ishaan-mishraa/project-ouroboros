import { cleanUrl, get, parseFeed, plainText, type Article } from "./feeds";

// Official archives, read one page a run, newest first, until they reach a year back.
// They give the record a past, so a change of position can be noticed.

export const ARCHIVE_DAYS = 330;

type ArchiveSource = { id: string; source: string; page: (n: number) => Promise<Article[]>; body?: (a: Article) => Promise<string> };

const KREMLIN = "http://en.kremlin.ru";

export function parseGovUk(json: { results?: { title: string; description?: string; link: string; public_timestamp: string }[] }): Article[] {
  return (json.results ?? []).flatMap((r) => {
    const url = cleanUrl(`https://www.gov.uk${r.link}`);
    return url && r.link.startsWith("/") ? [{ title: r.title, summary: r.description ?? "", url, source: "UK Foreign Office", publishedAt: new Date(r.public_timestamp).toISOString() }] : [];
  });
}

export function parseKremlinList(html: string): Article[] {
  return [...html.matchAll(/<a href="(\/events\/president\/transcripts\/(?:[a-z_]+\/)?\d+)" rel="bookmark"[\s\S]*?itemprop="name">([\s\S]*?)<\/span>[\s\S]*?<time[^>]*datetime="(\d{4}-\d\d-\d\d)"/g)].map((m) => ({
    title: plainText(m[2]), summary: "", url: KREMLIN + m[1], source: "Kremlin", publishedAt: `${m[3]}T12:00:00.000Z`,
  }));
}

/** The first paragraphs of a Kremlin transcript. Text is CC BY 4.0, and each claim links to its page. */
export function parseKremlinBody(html: string): string {
  const body = /itemprop="articleBody"[^>]*>([\s\S]*)/.exec(html)?.[1] ?? "";
  return [...body.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map((m) => plainText(m[1])).filter(Boolean).join(" ").slice(0, 2500);
}

export const ARCHIVES: ArchiveSource[] = [
  {
    id: "uk",
    source: "UK Foreign Office",
    page: async (n) => parseGovUk(await (await get(`https://www.gov.uk/api/search.json?filter_organisations=foreign-commonwealth-development-office&filter_format=speech&order=-public_timestamp&count=40&start=${(n - 1) * 40}&fields=title,description,link,public_timestamp`)).json()),
  },
  { id: "us", source: "White House", page: async (n) => parseFeed(await (await get(`https://www.whitehouse.gov/news/feed/?paged=${n}`)).text(), "White House") },
  {
    id: "ru",
    source: "Kremlin",
    page: async (n) => parseKremlinList(await (await get(`${KREMLIN}/events/president/transcripts/page/${n}`)).text()),
    body: async (a) => parseKremlinBody(await (await get(a.url)).text()),
  },
];
