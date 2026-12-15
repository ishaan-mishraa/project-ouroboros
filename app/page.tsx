import { ClaimBlock } from "@/components/claim";
import { Explorer } from "@/components/explorer";
import { count, formatTime } from "@/lib/format";
import { getOverview, WINDOW_DAYS } from "@/lib/store";

export const revalidate = 3600;

export default async function Home() {
  const { claims, conflicts, lastRun, sample } = await getOverview();
  const actors = new Set(claims.map((c) => c.actor)).size;

  return (
    <>
      <Explorer claims={claims} conflicts={conflicts}>
        <div className="intro">
          <h1>Where governments contradict each other, and themselves</h1>
          <p>
            {sample
              ? `Sample data: ${count(claims.length, "claim")} taken from real headlines of 14–15 December 2026 and labelled by hand.`
              : `${count(claims.length, "claim")} by ${count(actors, "actor")} in the last ${WINDOW_DAYS} days.${lastRun ? ` Last updated ${formatTime(lastRun.finishedAt)}.` : ""}`}
          </p>
        </div>
      </Explorer>
      {claims.length > 0 && (
        <section className="latest" aria-labelledby="latest-title">
          <h2 id="latest-title">Latest claims</h2>
          <div className="claims">{claims.toSorted((a, b) => b.publishedAt.localeCompare(a.publishedAt)).slice(0, 12).map((c) => <ClaimBlock key={c.id} claim={c} />)}</div>
        </section>
      )}
    </>
  );
}
