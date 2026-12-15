import type { Metadata } from "next";
import { FEEDS } from "@/lib/feeds";

export const metadata: Metadata = { title: "How it works", description: "How Ouroboros finds conflicting claims, and where it can go wrong." };

export default function HowItWorks() {
  return (
    <div className="page prose">
      <h1>How it works</h1>
      <p className="lede">An ouroboros is a snake that eats its own tail. Here the snake is the public record, and it bites wherever a government’s words run into its own past, or into someone else’s.</p>

      <h2>Once a day</h2>
      <ol>
        <li><strong>Read.</strong> New headlines and summaries are read from {FEEDS.length} public feeds: {FEEDS.map((f) => f.source).join(", ")}. State outlets are included because they carry a government’s position in its own words.</li>
        <li><strong>Extract.</strong> Gemini turns each article into at most two claims: who, on what topic, and whether it was something said or something done. A quote is kept only if those exact words appear in quotation marks in the source.</li>
        <li><strong>Match.</strong> Each claim becomes a list of 768 numbers that captures its meaning. The database finds the closest earlier claims on the same topic.</li>
        <li><strong>Judge.</strong> Gemini reads each close pair and decides whether both can hold. A difference in tone does not count. Only confident verdicts are shown.</li>
      </ol>

      <h2>What the lines mean</h2>
      <dl>
        <dt className="is-reversal">Reversal</dt><dd>An actor takes a position that conflicts with one it took before.</dd>
        <dt className="is-gap">Say–do gap</dt><dd>An actor’s actions conflict with its words.</dd>
        <dt className="is-dispute">Dispute</dt><dd>Two actors make claims that cannot both be true, or demand things that cannot both happen.</dd>
      </dl>

      <h2>Where it can go wrong</h2>
      <ul>
        <li>It reads headlines and summaries, not full articles, so context can be missing.</li>
        <li>A claim is what an outlet reported. The outlet may be wrong or partisan, and so may the model.</li>
        <li>A conflict does not say who is right. Positions also change for good reasons.</li>
        <li>The feeds are in English, so some countries are heard mostly through others.</li>
      </ul>
    </div>
  );
}
