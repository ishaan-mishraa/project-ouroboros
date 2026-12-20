// Builds data/un-votes.json from two CSV files in the CC0 dataset by Bailey, Strezhnev and Voeten
// (doi:10.7910/DVN/LEJUQZ): npx tsx scripts/build-votes.ts AgreementScores.csv IdealpointestimatesFP.csv
import { createReadStream, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { canonicalActor } from "../lib/actors";

const [agreement, countries] = process.argv.slice(2);
if (!agreement || !countries) throw new Error("Pass the two CSV files.");
const YEAR = 2024; // the latest year with agreement scores
const cells = (line: string) => [...line.matchAll(/"((?:[^"]|"")*)"|([^,]+)|(?<=,)(?=,|$)/g)].map((m) => m[1] ?? m[2] ?? "");

const [head, ...rows] = readFileSync(countries, "utf8").trim().split(/\r?\n/).map(cells);
const col = (name: string) => head!.indexOf(name);
const slug = new Map<string, string>();
for (const r of rows) if (Number(r[col("year")]) >= YEAR) slug.set(r[col("ccode")]!, canonicalActor(r[col("Countryname")]!)!.slug);

const score = new Map<string, number>();
for await (const line of createInterface({ input: createReadStream(agreement) })) {
  const [, , a, b, agree, year] = cells(line);
  if (Number(year) !== YEAR || agree === "NA") continue;
  const [x, y] = [slug.get(a!), slug.get(b!)];
  if (x && y && x < y) score.set(`${x}|${y}`, Math.round(Number(agree) * 100));
}
const actors = [...new Set(slug.values())].sort();
const likeness = actors.flatMap((x, i) => actors.slice(i + 1).map((y) => score.get(`${x}|${y}`) ?? -1));
writeFileSync("data/un-votes.json", JSON.stringify({ year: YEAR, actors, likeness }) + "\n");
console.log(`${actors.length} countries, ${score.size} pairs, ${likeness.filter((n) => n < 0).length} without a score`);
