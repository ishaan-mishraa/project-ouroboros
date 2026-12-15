import type { Metadata } from "next";
import Link from "next/link";
import { LineMark } from "@/components/line-mark";
import { FEEDS } from "@/lib/feeds";

export const metadata: Metadata = { title: "How it works", description: "How to read the ring, check a statement, and where the claims come from." };

export default function HowItWorks() {
  return (
    <div className="page prose">
      <h1>How it works</h1>
      <p className="lede">Ouroboros remembers what governments say and do, and shows you when it does not add up.</p>

      <section>
        <h2>Read the ring</h2>
        <div>
          <p>Each stretch of the snake is a country or an organisation. The more it has said lately, the longer its stretch. The lines inside show where claims clash.</p>
          <dl>
            <dt><LineMark type="dispute" />Dispute</dt><dd>Two of them disagree.</dd>
            <dt><LineMark type="reversal" />Reversal</dt><dd>One of them contradicts something it said before.</dd>
            <dt><LineMark type="gap" />Say–do gap</dt><dd>One of them says one thing and does another.</dd>
          </dl>
          <p>Choose a line to read both sides. Choose a name to see everything on record for that country.</p>
        </div>
      </section>

      <section>
        <h2>Check a statement</h2>
        <div>
          <p>Heard an official say something that sounds off? <Link href="/check">Paste it in</Link> and you will see what it clashes with, if anything.</p>
        </div>
      </section>

      <section>
        <h2>Where claims come from</h2>
        <div>
          <p>Every morning, an AI reads the news from {FEEDS.length} outlets around the world and notes who said or did what. It then looks back through the record. When two claims cannot both be true, it draws a line between them.</p>
          <p>Some of these outlets are run by governments. They are here so that each side is heard in its own words.</p>
          <p className="sources">{FEEDS.map((f) => f.source).join(", ")}</p>
        </div>
      </section>

      <section>
        <h2>Keep in mind</h2>
        <ul>
          <li>A line does not tell you who is right, only that the two claims clash.</li>
          <li>People change their minds for good reasons too.</li>
          <li>The AI reads headlines and summaries and can misunderstand them. Every claim links to its source, so you can check.</li>
        </ul>
      </section>

      <section>
        <h2>Why the name?</h2>
        <div><p>An ouroboros is an ancient symbol of a snake eating its own tail. Words have a way of coming back around too.</p></div>
      </section>
    </div>
  );
}
