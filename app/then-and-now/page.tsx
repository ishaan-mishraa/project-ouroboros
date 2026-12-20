import type { Metadata } from "next";
import { ThenExplorer } from "@/components/then-explorer";
import { brief, pairOfTheDay, PAIRS } from "@/lib/then-and-now";

export const revalidate = 3600;

const description = "What countries told the UN, and what they said years later, in their own words.";
export const metadata: Metadata = { title: "Then and now", description, openGraph: { title: "Then and now", description, type: "website" } };

export default function ThenAndNow() {
  const countries = new Set(PAIRS.map((p) => p.actor)).size;
  return (
    <ThenExplorer pairs={PAIRS.map(brief)} first={pairOfTheDay().id}>
      <div className="intro">
        <h1>Then and now</h1>
        <p>One country, one question, two answers years apart. {countries} countries in their own words, from their speeches at the UN.</p>
      </div>
    </ThenExplorer>
  );
}
