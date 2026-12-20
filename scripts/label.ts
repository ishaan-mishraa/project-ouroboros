// Judge real pairs yourself, without seeing what the model said: npm run label
// Answers are saved after each one, so you can stop and go on later. Then it scores the model.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { score, type Labels, type Pair } from "../lib/score";

const FILE = "data/labels.json";
const pairs = JSON.parse(readFileSync("data/pairs.json", "utf8")) as Pair[];
const labels: Labels = existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8")) : {};
const save = () => writeFileSync(FILE, JSON.stringify(labels, null, 1) + "\n");

const rl = createInterface({ input: process.stdin, output: process.stdout });
const left = pairs.filter((p) => !(p.id in labels));
if (left.length) console.log(`${left.length} pairs to go.\nConflict means: the same matter, and both cannot be true or held in good faith.\ny = conflict, n = no conflict, s = skip, q = stop\n`);

for (const p of left) {
  for (const s of [p.a, p.b]) console.log(`  ${s.actor}${s.speaker ? `, ${s.speaker}` : ""} (${s.kind}, ${s.source}, ${s.date})\n  ${s.claim}\n`);
  const answer = (await rl.question("Do they conflict? [y/n/s/q] ")).trim().toLowerCase();
  console.log();
  if (answer === "q") break;
  if (answer === "y" || answer === "n") {
    labels[p.id] = answer === "y";
    save();
  }
}
rl.close();

const s = score(pairs, labels);
if (!s.labelled) console.log("Nothing labelled yet.");
else {
  console.log(`${s.labelled} of ${pairs.length} pairs labelled.`);
  console.log(`When the model said conflict, you agreed ${s.hit} of ${s.hit + s.falseAlarm} times.`);
  console.log(`Of the conflicts you found, the model found ${s.hit} of ${s.hit + s.missed}.`);
  if (s.labelled < pairs.length || s.hit + s.falseAlarm < 30) console.log("Too few conflicts for a percentage you could quote. Label more as the record grows.");
}
