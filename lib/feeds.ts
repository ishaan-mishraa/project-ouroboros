import { XMLParser } from "fast-xml-parser";

export type Article = { title: string; summary: string; url: string; source: string; publishedAt: string };

// Public RSS/Atom feeds, read directly. State outlets are included on purpose: they carry
// their government's position in its own words, which is what gets compared.
export const FEEDS: { source: string; url: string }[] = [
  { source: "BBC", url: "https://feeds.bbci.co.uk/news/world/rss.xml" },
  { source: "Al Jazeera", url: "https://www.aljazeera.com/xml/rss/all.xml" },
  { source: "Deutsche Welle", url: "https://rss.dw.com/rdf/rss-en-world" },
  { source: "France 24", url: "https://www.france24.com/en/rss" },
  { source: "The Guardian", url: "https://www.theguardian.com/world/rss" },
  { source: "The Hindu", url: "https://www.thehindu.com/news/international/feeder/default.rss" },
  { source: "The Japan Times", url: "https://www.japantimes.co.jp/feed/" },
  { source: "CGTN", url: "https://www.cgtn.com/subscribe/rss/section/world.xml" },
  { source: "TASS", url: "https://tass.com/rss/v2.xml" },
  { source: "Kyiv Independent", url: "https://www.kyivindependent.com/news-archive/rss/" },
  { source: "Mehr News", url: "https://en.mehrnews.com/rss" },
  { source: "The Jerusalem Post", url: "https://www.jpost.com/rss/rssfeedsfrontpage.aspx" },
  { source: "Yonhap", url: "https://en.yna.co.kr/RSS/news.xml" },
  { source: "Dawn", url: "https://www.dawn.com/feeds/world" },
  { source: "White House", url: "https://www.whitehouse.gov/news/feed/" },
  { source: "Kremlin", url: "http://en.kremlin.ru/events/president/news/feed" },
  { source: "EU Council", url: "https://www.consilium.europa.eu/en/rss/pressreleases.ashx" },
  { source: "UK Foreign Office", url: "https://www.gov.uk/government/organisations/foreign-commonwealth-development-office.atom" },
];

const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@", trimValues: true, processEntities: true, htmlEntities: true });

const asArray = <T,>(v: T | T[] | undefined): T[] => (v === undefined ? [] : Array.isArray(v) ? v : [v]);

const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

export const plainText = (v: unknown) => text(v);

function text(v: unknown): string {
  const raw = typeof v === "object" && v !== null ? (v as Record<string, unknown>)["#text"] : v;
  return String(raw ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&(amp|lt|gt|quot|apos|nbsp);/g, (_, n: string) => NAMED[n] ?? " ")
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/[\u200b-\u200d\u2060\ufeff]/g, "")
    .replace(/\s+/g, " ")
    .replace(/ ([.,;:!?])/g, "$1")
    .trim();
}

function link(v: unknown): string {
  for (const l of asArray(v)) {
    if (typeof l === "string") return l;
    const o = l as Record<string, string> | null;
    if (o?.["@href"] && (!o["@rel"] || o["@rel"] === "alternate")) return o["@href"];
  }
  return "";
}

/** Drops tracking parameters, so the same story is recognised on the next run. */
export function cleanUrl(raw: string): string | null {
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    for (const k of [...u.searchParams.keys()]) if (/^(utm_|at_|maca|traffic_source|cmpid)/.test(k)) u.searchParams.delete(k);
    u.hash = "";
    return u.toString();
  } catch {
    return null;
  }
}

/** Some official feeds leave the summary empty and put the statement in the content. */
function summaryOf(it: Record<string, unknown>) {
  const short = text(it.description ?? it.summary);
  return short.length >= 40 ? short.slice(0, 600) : `${short} ${text(it.content)}`.trim().slice(0, 1200);
}

export function parseFeed(xml: string, source: string): Article[] {
  const doc = parser.parse(xml);
  const items = asArray<Record<string, unknown>>(doc?.rss?.channel?.item ?? doc?.["rdf:RDF"]?.item ?? doc?.feed?.entry);
  return items.flatMap((it) => {
    const url = cleanUrl(link(it.link));
    const title = text(it.title);
    const date = new Date(text(it.pubDate ?? it["dc:date"] ?? it.published ?? it.updated ?? it["a10:updated"]));
    if (!url || !title || Number.isNaN(date.getTime())) return [];
    return [{ title, summary: summaryOf(it), url, source, publishedAt: date.toISOString() }];
  });
}

/** Takes turns between sources, newest first, so a busy feed cannot crowd out the rest. */
export function interleave(groups: Article[][], limit: number): Article[] {
  const queues = groups.map((g) => [...g].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)));
  const out: Article[] = [];
  const seen = new Set<string>();
  for (let i = 0; out.length < limit && queues.some((q) => i < q.length); i++) {
    for (const q of queues) {
      const a = q[i];
      if (!a || seen.has(a.url) || out.length >= limit) continue;
      seen.add(a.url);
      out.push(a);
    }
  }
  return out;
}

export async function get(url: string): Promise<Response> {
  const res = await fetch(url, {
    headers: { "User-Agent": "Ouroboros/2.0 (+https://github.com/ishaan-mishraa/project-ouroboros)" },
    signal: AbortSignal.timeout(20_000),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`${new URL(url).hostname} answered ${res.status}`);
  return res;
}

export async function fetchFeeds(): Promise<{ groups: Article[][]; failed: string[] }> {
  const failed: string[] = [];
  const groups = await Promise.all(
    FEEDS.map(async ({ source, url }) => {
      try {
        return parseFeed(await (await get(url)).text(), source);
      } catch {
        failed.push(source);
        return [];
      }
    }),
  );
  return { groups, failed };
}
