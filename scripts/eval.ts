// Measures the judge against pairs labelled by hand: npm run eval (needs GEMINI_API_KEY in .env.local)
// Positives are the sample conflicts. Negatives are deliberately close: same topic, often same actor.
import sample from "../data/sample.json";
import { confirmConflicts, isConflict } from "../lib/confirm";
import { judgePairs } from "../lib/gemini";
import type { Claim } from "../lib/types";

const claims = new Map((sample.claims as Claim[]).map((c) => [c.id, c]));
const find = (start: string) => {
  const c = [...claims.values()].find((x) => x.claim.startsWith(start));
  if (!c) throw new Error(`No sample claim starts with "${start}"`);
  return c;
};

const NEGATIVES: [string, string][] = [
  ["Vladimir Putin agreed to holiday", "Russia is open to peace"],
  ["Russia did not invade", "Russia is open to peace"],
  ["Russia is open to peace", "Russia will not accept a scenario"],
  ["There is only one aggressor", "Russia should accept a full ceasefire"],
  ["Ending the war in Ukraine depends", "Vladimir Putin agreed to holiday"],
  ["Russian strikes hit two buses", "Russian forces struck"],
  ["Russia carried out a cyberattack", "Britain has no plans"],
  ["Britain is seeking the defeat", "Britain has no plans"],
  ["Iran will reopen the Strait", "Three more 'violating'"],
  ["Iran issued orders", "Iran will reopen the Strait"],
  ["China will take necessary measures", "The EU's push to diversify"],
  ["Israel's new government is moving", "Israel approved a state commission"],
];

const cases = [
  ...sample.conflicts.map((c) => ({ a: claims.get(c.a)!, b: claims.get(c.b)!, conflict: true })),
  ...NEGATIVES.map(([a, b]) => ({ a: find(a), b: find(b), conflict: false })),
];

const results: Awaited<ReturnType<typeof judgePairs>> = [];
for (let i = 0; i < cases.length; i += 10) results.push(...(await confirmConflicts(cases.slice(i, i + 10), judgePairs)));

let [hit, missed, falseAlarm, quiet] = [0, 0, 0, 0];
cases.forEach((c, i) => {
  const said = isConflict(results[i]);
  if (c.conflict) { if (said) hit++; else missed++; } else if (said) falseAlarm++; else quiet++;
  if (said !== c.conflict) console.log(`${c.conflict ? "MISSED" : "FALSE ALARM"}\n  ${c.a.claim}\n  ${c.b.claim}\n  ${results[i]?.explanation}`);
});
console.log(`\n${cases.length} pairs. Precision ${hit}/${hit + falseAlarm}, recall ${hit}/${hit + missed}, correct ${hit + quiet}/${cases.length}.`);
