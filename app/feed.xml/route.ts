import { conflictTitle } from "@/lib/format";
import { getOverview } from "@/lib/store";
import { groupStories } from "@/lib/stories";
import { TOPICS } from "@/lib/types";

export const revalidate = 3600;

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://ouroboros.ishaanm.dev";
const esc = (s: string) => s.replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);

export async function GET() {
  const { conflicts } = await getOverview();
  const items = groupStories(conflicts).slice(0, 30).map((s) => `<item>
<title>${esc(conflictTitle(s.lead))}</title>
<link>${SITE}/conflict/${s.id}</link>
<guid>${SITE}/conflict/${s.id}</guid>
<category>${esc(TOPICS[s.topic])}</category>
<pubDate>${new Date(s.lead.b.publishedAt).toUTCString()}</pubDate>
<description>${esc(`${s.lead.explanation} ${s.lead.a.actorName}: ${s.lead.a.claim} ${s.lead.b.actorName}: ${s.lead.b.claim}`)}</description>
</item>`);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
<title>Ouroboros</title>
<link>${SITE}</link>
<description>Where governments contradict each other, and themselves.</description>
<language>en</language>
${items.join("\n")}
</channel></rss>`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
