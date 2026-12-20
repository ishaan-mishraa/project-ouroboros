// Checks every "Then and now" quote, word for word, against the UN General Debate Corpus.
// Usage: npx tsx scripts/check-speeches.ts <folder with the corpus>   (doi.org/10.7910/DVN/0TJX8Y)
import { readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { PAIRS } from "../lib/then-and-now";

const folder = process.argv[2];
if (!folder) throw new Error("Give the folder with the corpus");
const files = new Map(readdirSync(folder, { recursive: true }).map(String).filter((f) => f.endsWith(".txt")).map((f) => [basename(f), join(folder, f)]));
// Line breaks, words split across lines, quote styles and bold marks belong to the page, not to the speech.
const flat = (s: string) => s.replace(/(\w)[-‐]\r?\n\s*(\w)/g, "$1$2").replace(/\*\*/g, "").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[­﻿]/g, "").replace(/\s+/g, " ");

let bad = 0;
for (const p of PAIRS) {
  for (const side of [p.then, p.now]) {
    const name = `${p.code}_${String(side.session).padStart(2, "0")}_${side.year}.txt`;
    const path = files.get(name);
    if (path && flat(readFileSync(path, "utf8")).includes(flat(side.scanned ?? side.quote))) continue;
    bad++;
    console.log(`Not found: ${p.id} ${side.year} in ${name}`);
  }
}
console.log(bad ? `${bad} quotes not found` : `All ${PAIRS.length * 2} quotes found, word for word`);
process.exitCode = bad ? 1 : 0;
