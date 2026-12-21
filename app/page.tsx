import Link from "next/link";
import { ClaimBlock } from "@/components/claim";
import { Explorer } from "@/components/explorer";
import { CHOICES, questionOfTheHour, QUESTIONS } from "@/lib/ballot";
import { count, formatTime } from "@/lib/format";
import { getOverview, WINDOW_DAYS } from "@/lib/store";
import { groupStories } from "@/lib/stories";
import { pairOfTheDay, PAIRS, type Pair } from "@/lib/then-and-now";
import { voteLine } from "@/lib/votes";

export const revalidate = 3600;

function Invite() {
  const at = questionOfTheHour();
  const q = QUESTIONS[at]!;
  return (
    <section className="invite" aria-labelledby="invite-title">
      <div>
        <h2 id="invite-title">How would you vote at the UN?</h2>
        <p>Find the country that votes like you.</p>
      </div>
      <div>
        <p>{q.question}</p>
        <div className="cast">{CHOICES.map(([c, name]) => <Link key={c} href={`/vote?q=${at}&first=${c}`} className={`cast-${c}`}>{name}</Link>)}</div>
      </div>
    </section>
  );
}

function Today({ pair }: { pair: Pair }) {
  return (
    <section className="today" aria-labelledby="today-title">
      <div>
        <p>Then and now, {pair.actorName}</p>
        <h2 id="today-title"><Link href={`/then-and-now/${pair.id}`}>{pair.question}</Link></h2>
        <Link href="/then-and-now">See {PAIRS.length - 1} more</Link>
      </div>
      {[pair.then, pair.now].map((s) => (
        <figure key={s.year}>
          <figcaption><strong>{s.year}</strong> {s.answer}</figcaption>
          <blockquote>“{s.quote}”</blockquote>
        </figure>
      ))}
    </section>
  );
}

export default async function Home() {
  const { claims, conflicts, lastRun, sample } = await getOverview();
  const stories = groupStories(conflicts);
  const votes = Object.fromEntries(stories.map((s) => [s.id, voteLine(s.lead) ?? ""]));
  const actors = new Set(claims.map((c) => c.actor)).size;

  return (
    <>
      <Explorer claims={claims} stories={stories} votes={votes} feature={<><Invite /><Today pair={pairOfTheDay()} /></>}>
        <div className="intro">
          <h1>Where governments contradict each other, and themselves</h1>
          <p>
            {sample
              ? `Sample data: ${count(claims.length, "claim")} taken from real headlines of 14–15 December 2026 and labelled by hand.`
              : `${count(claims.length, "claim")} by ${count(actors, "actor")} in the last ${WINDOW_DAYS} days.${lastRun ? ` Last updated ${formatTime(lastRun.finishedAt)}.` : ""}`}
          </p>
        </div>
      </Explorer>
      <section className="ask" aria-labelledby="ask-title">
        <h2 id="ask-title">Heard an official say something that sounds off?</h2>
        <form action="/check">
          <label htmlFor="ask" className="sr-only">Statement</label>
          <input id="ask" name="statement" required minLength={15} maxLength={400} placeholder="Iran will keep the Strait of Hormuz closed." autoComplete="off" />
          <button type="submit" className="button">Check it</button>
        </form>
      </section>
      {claims.length > 0 && (
        <section className="latest" aria-labelledby="latest-title">
          <div className="latest-head">
            <h2 id="latest-title">Latest claims</h2>
            <Link href="/record">Search all claims</Link>
          </div>
          <div className="claims">{claims.toSorted((a, b) => b.publishedAt.localeCompare(a.publishedAt)).slice(0, 12).map((c) => <ClaimBlock key={c.id} claim={c} />)}</div>
        </section>
      )}
      <nav className="more" aria-label="More to explore">
        <Link href="/versus"><strong>Put two countries side by side</strong><span>Where they clash, and how alike they have voted at the UN since 1946.</span></Link>
        <a href="/feed.xml"><strong>Follow new conflicts</strong><span>Add the RSS feed to your reader.</span></a>
      </nav>
    </>
  );
}
