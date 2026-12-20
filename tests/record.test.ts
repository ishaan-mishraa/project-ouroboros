import { describe, expect, it } from "vitest";
import { parseGovUk, parseKremlinBody, parseKremlinList } from "@/lib/archive";
import { parseFeed } from "@/lib/feeds";
import { groupStories } from "@/lib/stories";
import type { Claim, Conflict, ConflictType } from "@/lib/types";
import { voteLikeness, voteLine } from "@/lib/votes";

describe("official archives", () => {
  it("reads GOV.UK search results and ignores outside links", () => {
    const row = { title: "UK statement", description: "At the UN", link: "/government/speeches/x", public_timestamp: "2026-12-18T18:12:00Z" };
    expect(parseGovUk({ results: [row, { ...row, link: "https://elsewhere.org" }] })).toEqual([
      { title: "UK statement", summary: "At the UN", url: "https://www.gov.uk/government/speeches/x", source: "UK Foreign Office", publishedAt: "2026-12-18T18:12:00.000Z" },
    ]);
    expect(parseGovUk({})).toEqual([]);
  });
  it("reads the Kremlin's list and the text of a transcript", () => {
    const list = `<a href="/events/president/transcripts/81587" rel="bookmark" itemprop="url"><span class="entry-title p-name" itemprop="name">Workers&#39;&nbsp;Day</span> <span><time class="published" datetime="2026-12-20" itemprop="datePublished">December 20</time></span></a>
      <a href="/events/president/transcripts/81587" rel="bookmark" aria-hidden="true" class="tabs_article"><i></i></a>`;
    expect(parseKremlinList(list)).toEqual([{ title: "Workers' Day", summary: "", url: "http://en.kremlin.ru/events/president/transcripts/81587", source: "Kremlin", publishedAt: "2026-12-20T12:00:00.000Z" }]);
    expect(parseKremlinBody(`<p>menu</p><div itemprop="articleBody"><p>First <b>point</b>.</p><p></p><p>Second.</p></div>`)).toBe("First point. Second.");
  });
  it("uses the content of a feed when its summary is empty", () => {
    const atom = `<feed><entry><title>T</title><link rel="alternate" href="https://k.ru/x"/><updated>2026-12-14T16:33:57Z</updated><summary> </summary><content type="html">&lt;p&gt;The President said the talks will go on.&lt;/p&gt;</content></entry></feed>`;
    expect(parseFeed(atom, "K")[0]?.summary).toBe("The President said the talks will go on.");
  });
});

it("reads the date field the EU Council uses", () => {
  const rss = `<rss><channel><item><link>https://eu.eu/x</link><title>T</title><description>D</description><a10:updated>2026-12-18T16:35:00+01:00</a10:updated></item></channel></rss>`;
  expect(parseFeed(rss, "EU Council")[0]?.publishedAt).toBe("2026-12-18T15:35:00.000Z");
});

describe("stories", () => {
  const conflict = (id: number, a: string, b: string, day: string, topic = "nuclear", type: ConflictType = "dispute"): Conflict => {
    const claim = (actor: string) => ({ actor, topic, publishedAt: `${day}T00:00:00Z` }) as unknown as Claim;
    return { id, type, kind: type === "dispute" ? "stance" : "change", question: null, answers: null, confidence: 1, explanation: "", a: claim(a), b: claim(b) };
  };
  it("tells one argument once, newest first, whichever side spoke first", () => {
    const stories = groupStories([conflict(1, "uk", "russia", "2026-12-01"), conflict(2, "russia", "uk", "2026-12-10"), conflict(3, "us", "iran", "2026-12-05")]);
    expect(stories.map((s) => [s.id, s.earlier.map((c) => c.id)])).toEqual([[2, [1]], [3, []]]);
  });
  it("keeps other topics, other types, long gaps and unsorted topics apart", () => {
    const stories = groupStories([
      conflict(1, "uk", "russia", "2026-06-01"), conflict(2, "uk", "russia", "2026-12-01"), conflict(3, "uk", "russia", "2026-12-01", "climate"),
      conflict(4, "uk", "uk", "2026-12-01", "nuclear", "reversal"), conflict(5, "uk", "russia", "2026-12-01", "other"), conflict(6, "uk", "russia", "2026-12-02", "other"),
    ]);
    expect(stories).toHaveLength(6);
  });
});

describe("UN votes", () => {
  it("matches the source values in either order", () => {
    expect(voteLikeness("united-states", "united-kingdom")).toBe(79); // 0.7876
    expect(voteLikeness("russia", "united-kingdom")).toBe(42); // 0.4211
    expect(voteLikeness("united-kingdom", "russia")).toBe(42);
  });
  it("says nothing for bodies that do not vote, or for an actor and itself", () => {
    expect(voteLikeness("european-union", "russia")).toBeNull();
    expect(voteLikeness("iran", "iran")).toBeNull();
    const side = (actor: string, actorName: string) => ({ actor, actorName });
    const c = (type: string, a: object, b: object) => ({ type, a, b }) as unknown as Conflict;
    expect(voteLine(c("dispute", side("united-kingdom", "United Kingdom"), side("russia", "Russia")))).toBe("At the UN in 2024, the votes of the United Kingdom and Russia matched 42%.");
    expect(voteLine(c("gap", side("russia", "Russia"), side("russia", "Russia")))).toBeNull();
  });
});
