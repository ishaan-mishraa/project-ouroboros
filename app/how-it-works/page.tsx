import type { Metadata } from "next";
import Link from "next/link";
import { Fragment } from "react";
import { LineMark } from "@/components/line-mark";
import { FEEDS } from "@/lib/feeds";
import { PER_BALLOT, QUESTIONS } from "@/lib/ballot";
import { FIRST_YEAR, LAST_YEAR, PAIRS } from "@/lib/then-and-now";
import { KIND_IDS, KINDS } from "@/lib/types";

export const metadata: Metadata = { title: "How it works", description: "How to read the ring and the map, what Then and now is, and where the claims come from." };

export default function HowItWorks() {
  return (
    <div className="page prose">
      <h1>How it works</h1>
      <p className="lede">Ouroboros remembers what governments say and do, and shows you when it does not add up.</p>

      <section>
        <h2>Read the ring</h2>
        <div>
          <p>Each stretch of the snake is a country or an organisation. The more it has said lately, the longer its stretch. The lines inside show where claims clash. Blue lines join two of them. Red lines are one of them clashing with itself.</p>
          <dl>
            {KIND_IDS.map((k) => <Fragment key={k}><dt><LineMark type={KINDS[k].type} />{KINDS[k].label}</dt><dd>{KINDS[k].about}</dd></Fragment>)}
          </dl>
          <p>Choose a line to read both sides. Choose a name to see everything on record for that country. Switch to the map to see the same lines across the world. When the same argument comes up again, it stays one line with its history behind it.</p>
        </div>
      </section>

      <section>
        <h2>Then and now</h2>
        <div>
          <p>Leaders speak at the UN every September, and every word is kept. <Link href="/then-and-now">Then and now</Link> puts two of those speeches side by side: the same country, the same question, two different answers.</p>
          <p>An AI searched the speeches from {FIRST_YEAR} to {LAST_YEAR} and picked out {PAIRS.length} pairs. Every quote was then checked word for word against the UN record, and you can open each one to read what came before and after it. Often a new government was speaking, and the note between the quotes says so.</p>
        </div>
      </section>

      <section>
        <h2>Your vote</h2>
        <div>
          <p><Link href="/vote">Vote on {PER_BALLOT} real UN resolutions</Link> and find the country that votes like you. Your {PER_BALLOT} are drawn at random from {QUESTIONS.length}, so your friends will get different ones. The questions put each resolution in plain words, and the full text is one tap away. Your answers are never saved.</p>
        </div>
      </section>

      <section>
        <h2>Check a statement</h2>
        <div>
          <p>Heard an official say something that sounds off? <Link href="/check">Paste it in</Link> and you will see what it clashes with, if anything.</p>
        </div>
      </section>

      <section>
        <h2>Look around</h2>
        <div>
          <p><Link href="/record">Search the record</Link> for any word, country or topic. <Link href="/versus">Put two countries side by side</Link> to see where they clash and how alike they have voted at the UN since 1946.</p>
        </div>
      </section>

      <section>
        <h2>Where claims come from</h2>
        <div>
          <p>Every morning, an AI goes through the headlines of {FEEDS.length} news outlets and government websites and notes who said or did what. It also works its way back through a year of official statements from London, Washington and Moscow, so it can notice when a position changes.</p>
          <p>When two claims give different answers to the same question, it reads them a second time to be sure, then draws a line between them. Some of the outlets are run by governments. They are here so that each side is heard in its own words.</p>
          <p className="sources">{FEEDS.map((f) => f.source).join(", ")}</p>
        </div>
      </section>

      <section>
        <h2>Keep in mind</h2>
        <ul>
          <li>A line does not tell you who is right, only that the two claims clash.</li>
          <li>People change their minds for good reasons too.</li>
          <li>The AI reads headlines and summaries and can misunderstand them. Every claim links to its source, so you can check.</li>
          <li>If a line looks wrong, choose “This looks wrong” beside it. Reports are reviewed.</li>
        </ul>
      </section>

      <section>
        <h2>Why the name?</h2>
        <div><p>An ouroboros is an ancient symbol of a snake eating its own tail. Words have a way of coming back around too.</p></div>
      </section>

      <section>
        <h2>Credits</h2>
        <div className="sources">
          <p>UN voting data: Bailey, Strezhnev and Voeten, <a href="https://doi.org/10.7910/DVN/LEJUQZ">Harvard Dataverse</a>. Two countries that always vote alike score 100%, and an abstention against a yes or no counts as half.</p>
          <p>UN speeches: Jankin, Baturo and Dasandi, <a href="https://doi.org/10.7910/DVN/0TJX8Y">UN General Debate Corpus</a>. Map: <a href="https://www.naturalearthdata.com">Natural Earth</a>. It has no borders on purpose.</p>
          <p>UK statements: <a href="https://www.gov.uk">GOV.UK</a>, under the <a href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/">Open Government Licence</a>. Kremlin transcripts: <a href="http://en.kremlin.ru">kremlin.ru</a>, under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.</p>
        </div>
      </section>
    </div>
  );
}
