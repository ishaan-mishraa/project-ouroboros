import { describe, expect, it } from "vitest";
import sample from "@/data/sample.json";
import { canonicalActor } from "@/lib/actors";
import { cleanUrl, interleave, parseFeed, type Article } from "@/lib/feeds";
import { conflictTitle, shortName } from "@/lib/format";
import { groundedQuote, worthRetrying, asksOneThing, differ } from "@/lib/gemini";
import { fitKind } from "@/lib/types";

describe("canonicalActor", () => {
  it.each([
    ["U.S.", "united-states"], ["the United States", "united-states"], ["White House", "united-states"],
    ["Kremlin", "russia"], ["UK", "united-kingdom"], ["Türkiye", "turkey"], ["The EU", "european-union"], ["Kuwait", "kuwait"],
  ])("%s becomes %s", (raw, slug) => expect(canonicalActor(raw)?.slug).toBe(slug));
  it("keeps the two Koreas apart", () => expect(canonicalActor("DPRK")?.slug).not.toBe(canonicalActor("Republic of Korea")?.slug));
  it("rejects empty names", () => expect(canonicalActor(" . ")).toBeNull());
});

describe("parseFeed", () => {
  it("reads RSS, strips markup and tracking", () => {
    const xml = `<rss><channel><item><title><![CDATA[A &amp; B talk]]></title><description>&lt;p&gt;Some  text&lt;/p&gt;</description>
      <link>https://x.org/a?at_medium=RSS&amp;id=4</link><pubDate>Tue, 15 Dec 2026 10:00:00 GMT</pubDate></item></channel></rss>`;
    expect(parseFeed(xml, "X")).toEqual([{ title: "A & B talk", summary: "Some text", url: "https://x.org/a?id=4", source: "X", publishedAt: "2026-12-15T10:00:00.000Z" }]);
  });
  it("reads Atom links and RDF items", () => {
    const atom = `<feed><entry><title>T</title><link rel="alternate" href="https://g.uk/x"/><updated>2026-12-14T16:33:57Z</updated><summary>S</summary></entry></feed>`;
    expect(parseFeed(atom, "G")[0]?.url).toBe("https://g.uk/x");
    const rdf = `<rdf:RDF><item><title>T</title><link>https://d.de/x</link><dc:date>2026-12-14T16:33:57Z</dc:date></item></rdf:RDF>`;
    expect(parseFeed(rdf, "D")).toHaveLength(1);
  });
  it("skips items without a usable date or link", () => {
    expect(parseFeed(`<rss><channel><item><title>T</title><link>javascript:alert(1)</link><pubDate>Tue, 15 Dec 2026 10:00:00 GMT</pubDate></item></channel></rss>`, "X")).toEqual([]);
    expect(cleanUrl("not a url")).toBeNull();
  });
});

it("interleaves sources so one busy feed cannot take every slot", () => {
  const make = (s: string, n: number): Article[] => Array.from({ length: n }, (_, i) => ({ title: `${s}${i}`, summary: "", url: `https://${s}/${i}`, source: s, publishedAt: `2026-12-15T10:0${i}:00Z` }));
  expect(interleave([make("a", 9), make("b", 2)], 5).map((a) => a.title)).toEqual(["a8", "b1", "a7", "b0", "a6"]);
});

describe("groundedQuote", () => {
  const article = { title: "No 10 says ‘only one aggressor in this situation’", summary: "", url: "", source: "", publishedAt: "" };
  it("keeps words that are in the source", () => expect(groundedQuote('"only one aggressor in this situation"', article)).toBe("only one aggressor in this situation"));
  it("drops the reporter's own words", () => {
    const report = { ...article, title: "Trump made it clear that Ukraine is partly to blame" };
    expect(groundedQuote("Ukraine is partly to blame", report)).toBeNull();
    expect(groundedQuote("No 10 says ‘only one aggressor in this situation", article)).toBeNull();
  });
  it("drops invented or trivial quotes", () => {
    expect(groundedQuote("Russia is the only aggressor", article)).toBeNull();
    expect(groundedQuote("aggressor", article)).toBeNull();
  });
});

it("retries limits and outages, not a rejected key", () => {
  expect([400, 401, 403, 404].map((status) => worthRetrying({ status }))).toEqual([false, false, false, false]);
  expect([429, 500, 503].map((status) => worthRetrying({ status }))).toEqual([true, true, true]);
  expect(worthRetrying(new SyntaxError("bad JSON"))).toBe(true);
});

it("names conflicts by who and how", () => {
  const s = { actor: "x", kind: "statement" as const };
  const other = { ...s, actor: "y" };
  expect(fitKind("blame", s, other)).toBe("blame");
  expect(fitKind("promise", s, s)).toBe("promise");
  // A kind from the wrong half, an unknown one, or none at all falls back to what the claims themselves show.
  expect(fitKind("change", s, other)).toBe("stance");
  expect(fitKind("blame", s, s)).toBe("change");
  expect(fitKind(null, s, { ...s, kind: "action" })).toBe("gap");
  expect(fitKind("nonsense", s, other)).toBe("stance");
});

it("sample data is consistent with the app's own rules", () => {
  const byId = new Map(sample.claims.map((c) => [c.id, c]));
  for (const c of sample.claims) expect(canonicalActor(c.actorName)?.slug).toBe(c.actor);
  for (const c of sample.conflicts) {
    const [a, b] = [byId.get(c.a)!, byId.get(c.b)!] as { actor: string; kind: "statement" | "action"; topic: string }[];
    expect(fitKind(c.kind, a!, b!)).toBe(c.kind);
    expect(c.question).toMatch(/\?$/);
    expect(new Set(c.answers).size).toBe(2);
    expect(a!.topic).toBe(b!.topic);
  }
});

it("writes titles and short names people would write", () => {
  const c = (type: "dispute" | "gap", a: string, b: string) => ({ type, a: { actorName: a }, b: { actorName: b } }) as unknown as Parameters<typeof conflictTitle>[0];
  expect(conflictTitle(c("dispute", "United States", "European Parliament"))).toBe("The United States and the European Parliament disagree");
  expect(conflictTitle(c("dispute", "Kuwait", "Iran"))).toBe("Kuwait and Iran disagree");
  expect(conflictTitle({ ...c("dispute", "Kuwait", "Iran"), question: "Who fired first?" })).toBe("Who fired first?");
  expect(shortName("International Criminal Court")).toBe("ICC");
  expect(shortName("European Parliament")).toBe("European Parliament");
});

it("does not take two answers of the same kind for a clash", () => {
  expect(differ("Yes, condemned the attack", "Yes, carried out the strikes")).toBe(false);
  expect(differ("No", "no")).toBe(false);
  expect(differ("Yes, three were hit", "No, none were")).toBe(true);
  expect(differ("Both sides", "Russia alone")).toBe(true);
  expect(differ("Yes", "Not until the talks end")).toBe(true);
});

it("lets through questions that ask one thing", () => {
  expect(["Who is hindering peace or taking sides in the war?", "Who fired? And why?"].map(asksOneThing)).toEqual([false, false]);
  expect(["Did Russia invade Ukraine?", "Was the man armed or unarmed?", "Who ordered the strike?"].map(asksOneThing)).toEqual([true, true, true]);
});
