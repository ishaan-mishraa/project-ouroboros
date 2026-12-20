import Link from "next/link";
import { formatDay } from "@/lib/format";
import type { Claim } from "@/lib/types";

/** One claim with who made it, the source's own words when we have them, and a link to check it. */
export function ClaimBlock({ claim, linkActor = true, answer }: { claim: Claim; linkActor?: boolean; answer?: string | undefined }) {
  return (
    <article className="claim">
      <p className="claim-who">
        {linkActor ? <Link href={`/actor/${claim.actor}`}>{claim.actorName}</Link> : null}
        {claim.speaker ? <span>{linkActor ? ", " : ""}{claim.speaker}</span> : null}
        {claim.kind === "action" ? <span className="claim-kind">Action</span> : null}
      </p>
      {answer ? <p className="claim-answer">{answer}</p> : null}
      <p className="claim-text">{claim.claim}</p>
      {claim.quote && !claim.claim.includes(claim.quote) ? <p className="claim-quote">“{claim.quote}”</p> : null}
      <p className="claim-source">
        <a href={claim.url} target="_blank" rel="noreferrer">{claim.source}</a>, {formatDay(claim.publishedAt)}
      </p>
    </article>
  );
}
