import { expect, it, vi } from "vitest";
import { confirmConflicts } from "@/lib/confirm";
import type { Judgement, Side } from "@/lib/gemini";

const pair = (claim: string) => ({ a: { claim } as Side, b: { claim } as Side });
const say = (conflict: boolean, confidence = 0.9): Judgement => ({ conflict, confidence, explanation: "" });

it("keeps a conflict only when the second reading agrees", async () => {
  const judge = vi.fn()
    .mockResolvedValueOnce([say(true), say(false), say(true), say(true, 0.5), say(true)])
    .mockResolvedValueOnce([say(true), say(false), null]);
  const out = await confirmConflicts(["p", "q", "r", "s", "t"].map(pair), judge);
  expect(judge.mock.calls[1]![0].map((p: { a: Side }) => p.a.claim)).toEqual(["p", "r", "t"]); // only confident conflicts are read again
  expect(judge.mock.calls[1]![1]).toBe(true);
  expect(out.map((j) => j?.conflict ?? null)).toEqual([true, false, false, true, null]);
});

it("skips the second reading when nothing conflicts", async () => {
  const judge = vi.fn().mockResolvedValueOnce([say(false)]);
  await confirmConflicts([pair("p")], judge);
  expect(judge).toHaveBeenCalledTimes(1);
});
