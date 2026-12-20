import { describe, expect, it } from "vitest";
import { closestPairs, locate, MAX_CHARS, paginate, parts, size, type Passage } from "@/lib/documents";
import { EXAMPLE } from "@/lib/example";

const doc = { name: "d", pages: ["The works are completed\nwithin 18 months.", "Payment is made within 30 days – “net”."] };

it("finds the page a quote is really on, across line breaks and typography", () => {
  expect(locate(doc, "completed within 18 months", 1)).toBe(1);
  expect(locate(doc, 'within 30 days - "net"', 1)).toBe(2); // the model guessed the wrong page
  expect(locate(doc, "within 45 days of invoice", 2)).toBeNull(); // not in the document
  expect(locate(doc, "18", 1)).toBeNull(); // too short to prove anything
});

it("splits long documents without losing pages", () => {
  const long = { name: "l", pages: ["a".repeat(9000), "", "b".repeat(9000), "c".repeat(9000)] };
  const split = parts(long, 20_000);
  expect(split.map((p) => p.map((x) => x.page))).toEqual([[1, 3], [4]]);
  expect(paginate("one\n\ntwo\n\nthree", 8)).toEqual(["one\n\ntwo", "three"]);
  expect(paginate("   ")).toEqual([]);
});

describe("closestPairs", () => {
  const p = (d: 0 | 1, quote: string): Passage => ({ doc: d, page: 1, quote, fact: quote });
  const near = [1, 0.1], same = [1, 0], far = [0, 1];
  it("compares across two documents only", () => {
    const pairs = closestPairs([p(0, "a"), p(0, "b"), p(1, "c"), p(1, "d")], [same, near, same, far]);
    expect(pairs.map(([x, y]) => x.quote + y.quote)).toEqual(["ac", "bc"]);
  });
  it("compares one document with itself, but not repeated wording", () => {
    expect(closestPairs([p(0, "pay in 30 days"), p(0, "Pay in 30 days"), p(0, "pay in 45 days")], [same, same, near]).map(([x, y]) => [x.quote, y.quote])).toEqual([
      ["pay in 30 days", "pay in 45 days"], ["Pay in 30 days", "pay in 45 days"],
    ]);
  });
});

it("keeps the example inside the limits", () => {
  for (const d of EXAMPLE) {
    expect(size(d)).toBeLessThan(MAX_CHARS);
    expect(d.pages.length).toBeGreaterThan(1);
  }
});
