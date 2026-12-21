// Builds data/likeness-by-year.json from AgreementScores.csv in the CC0 dataset by Bailey, Strezhnev and Voeten
// (doi:10.7910/DVN/LEJUQZ): npx tsx scripts/build-likeness.ts AgreementScores.csv names.json
// names.json maps the dataset's country codes to names, taken from its vote records.
import { createReadStream, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { canonicalActor } from "../lib/actors";
import votes from "../data/un-votes.json";

const [scores, names] = process.argv.slice(2);
if (!scores || !names) throw new Error("Pass the scores and the names.");
const known = new Set(votes.actors);
const slug = new Map(Object.entries(JSON.parse(readFileSync(names, "utf8")) as Record<string, string>).map(([code, name]) => [Number(code), canonicalActor(name.replace(" & ", " "))!.slug]));
const [FIRST, LAST] = [1946, votes.year];
const span = LAST - FIRST + 1;
const n = votes.actors.length;
const at = new Map(votes.actors.map((a, i) => [a, i]));
const out = Buffer.alloc(((n * (n - 1)) / 2) * span, 255); // 255: no score that year

let columns: string[] = [];
let filled = 0;
for await (const line of createInterface({ input: createReadStream(scores) })) {
  const cells = line.replace(/"/g, "").split(",");
  if (!columns.length) { columns = cells; continue; }
  const cell = (name: string) => cells[columns.indexOf(name)]!;
  const [a, b] = [slug.get(Number(cell("ccode1"))), slug.get(Number(cell("ccode2")))];
  const [i, j, score] = [at.get(a ?? ""), at.get(b ?? ""), Number(cell("agree"))];
  if (i === undefined || j === undefined || i >= j || !Number.isFinite(score) || cell("agree") === "") continue;
  out[(i * n - (i * (i + 1)) / 2 + (j - i - 1)) * span + Number(cell("year")) - FIRST] = Math.round(score * 100);
  filled++;
}
writeFileSync("data/likeness-by-year.json", JSON.stringify({ first: FIRST, last: LAST, scores: out.toString("base64") }) + "\n");
console.log(`${filled} scores, ${votes.actors.filter((a) => !known.has(a) || ![...slug.values()].includes(a)).join(", ") || "every country named"}`);
