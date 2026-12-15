import { expect, it } from "vitest";
import { chunk, inParallel } from "@/lib/batch";

it("runs every job once, never more than the width at a time", async () => {
  let now = 0, peak = 0;
  const done: number[] = [];
  await inParallel([1, 2, 3, 4, 5, 6, 7], 3, async (n) => {
    peak = Math.max(peak, ++now);
    await new Promise((r) => setTimeout(r, 5));
    now--;
    done.push(n);
  });
  expect(done.sort()).toEqual([1, 2, 3, 4, 5, 6, 7]);
  expect(peak).toBe(3);
  await inParallel([], 3, async () => { throw new Error("should not run"); });
});

it("splits into chunks", () => expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]));
