import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ClaimBlock } from "@/components/claim";
import { conflictTitle, count } from "@/lib/format";
import { getActor, listActors } from "@/lib/store";
import { TOPICS, type Topic } from "@/lib/types";
import { VOTE_YEAR, votingNeighbours } from "@/lib/votes";

export const revalidate = 3600;
export const generateStaticParams = () => [];

type Props = { params: Promise<{ slug: string }> };
const load = cache(getActor);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const actor = await load((await params).slug);
  return actor ? { title: actor.name, description: `What ${actor.name} has said and done, and where it conflicts.` } : {};
}

export default async function ActorPage({ params }: Props) {
  const { slug } = await params;
  const actor = await load(slug);
  if (!actor) notFound();
  const neighbours = votingNeighbours(slug, await listActors());

  const byTopic = Object.entries(Object.groupBy(actor.claims, (c) => c.topic)) as [Topic, typeof actor.claims][];
  byTopic.sort((a, b) => b[1].length - a[1].length);
  const own = actor.conflicts.filter((c) => c.type !== "dispute").length;

  return (
    <div className="page">
      <h1>{actor.name}</h1>
      <p className="lede">{count(actor.claims.length, "claim")} on record, {count(own, "conflict")} with itself and {count(actor.conflicts.length - own, "dispute")} with others.</p>

      {neighbours && (
        <dl className="neighbours">
          {([["Votes most like", neighbours.most], ["Votes least like", neighbours.least]] as const).map(([label, list]) => (
            <div key={label}>
              <dt>{label}</dt>
              {list.map((n) => <dd key={n.slug}><Link href={`/versus?a=${slug}&b=${n.slug}`}>{n.name}</Link> {n.likeness}%</dd>)}
            </div>
          ))}
          <p>UN General Assembly, {VOTE_YEAR}, among countries on this record.</p>
        </dl>
      )}

      {actor.conflicts.length > 0 && (
        <section className="actor-conflicts">
          <h2>Conflicts</h2>
          {actor.conflicts.map((c) => (
            <details key={c.id} className={`is-${c.type}`}>
              <summary><strong>{conflictTitle(c)}</strong> <span>{c.explanation}</span></summary>
              <div className={`pair is-${c.type}`}><ClaimBlock claim={c.a} /><ClaimBlock claim={c.b} /></div>
            </details>
          ))}
        </section>
      )}

      {byTopic.map(([topic, claims]) => (
        <section key={topic} className="topic">
          <h2>{TOPICS[topic] ?? topic}</h2>
          <div>{claims.map((c) => <ClaimBlock key={c.id} claim={c} linkActor={false} />)}</div>
        </section>
      ))}
    </div>
  );
}
