import { expect, it, vi } from "vitest";
import type { Article } from "@/lib/feeds";
import { readAll } from "@/lib/read";

const article = (title: string, source = "BBC"): Article => ({ title, source, summary: "", url: `https://x/${title}`, publishedAt: "" });
const batch = [article("a"), article("b"), article("c"), article("d", "Kremlin"), article("e", "UK Foreign Office")];

it("reads again what was passed over, and official statements that came back empty", async () => {
  const read = vi.fn()
    .mockResolvedValueOnce([{ article: 0, claims: ["A"] }, { article: 1, claims: [] }, { article: 3, claims: [] }, { article: 4, claims: ["E"] }]) // c is missing
    .mockResolvedValueOnce([{ article: 0, claims: ["C"] }, { article: 1, claims: ["D1", "D2", "D3"] }]);
  const out = await readAll(batch, read);
  expect(read.mock.calls[1]![0].map((a: Article) => a.title)).toEqual(["c", "d"]); // b is ordinary news with nothing in it
  expect(out.map((x) => [x.article.title, x.claim])).toEqual([["a", "A"], ["c", "C"], ["d", "D1"], ["d", "D2"], ["e", "E"]]);
});

it("reads once when every article is answered, and ignores numbers that do not exist", async () => {
  const read = vi.fn().mockResolvedValueOnce([{ article: 0, claims: ["A"] }, { article: 1, claims: [] }, { article: 9, claims: ["?"] }]);
  expect(await readAll(batch.slice(0, 2), read)).toEqual([{ article: batch[0], claim: "A" }]);
  expect(read).toHaveBeenCalledTimes(1);
});
