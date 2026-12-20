import { describe, expect, it } from "vitest";
import sample from "@/data/sample.json";
import { buildQuestions, hideActor } from "@/lib/quiz";
import type { Claim } from "@/lib/types";

const hide = (claim: string, actorName: string, speaker: string | null = null) => hideActor({ claim, actorName, speaker });

describe("hideActor", () => {
  it.each([
    ["Russia will not accept a scenario that lets Kyiv regroup its forces.", "Russia", null, "_____ will not accept a scenario that lets Kyiv regroup its forces."],
    ["Russian President Vladimir Putin said the Russians' patience with the talks is limited.", "Russia", "Vladimir Putin", "_____ said _____ patience with the talks is limited."],
    ["The United States will add three more companies to its export list.", "United States", null, "_____ will add three more companies to its export list."],
    ["The U.S. and India plan to prepare a trade agreement for signature.", "United States", null, "_____ and India plan to prepare a trade agreement for signature."],
    ["Britain's aim is a lasting ceasefire in Ukraine and a British role in it.", "United Kingdom", null, "_____ aim is a lasting ceasefire in Ukraine and a _____ role in it."],
    ["Ukrainian forces will hold their positions near the city through winter.", "Ukraine", null, "_____ forces will hold their positions near the city through winter."],
  ])("%s", (claim, actor, speaker, hidden) => expect(hide(claim, actor, speaker)).toBe(hidden));
  it("does not touch lookalike words or other countries", () => {
    expect(hide("Iran says Iraq must protect its own borders from now on.", "Iran")).toBe("_____ says Iraq must protect its own borders from now on.");
    expect(hide("China asks us to discuss the machinery trade again next month.", "United States")).toBe("China asks us to discuss the machinery trade again next month.");
  });
  it("drops claims with too little left to go on", () => expect(hide("Russia rejects Russian defeat.", "Russia")).toBeNull());
});

it("builds fair questions: one right answer, and no wrong option named in the text", () => {
  const questions = buildQuestions(sample.claims as Claim[], 10);
  expect(questions.length).toBeGreaterThan(3);
  for (const q of questions) {
    expect(new Set(q.options).size).toBe(4);
    expect(q.options).toContain(q.answer);
    expect(q.text).not.toContain(q.answer);
    for (const o of q.options) if (o !== q.answer) expect(q.text).not.toContain(o);
  }
});
