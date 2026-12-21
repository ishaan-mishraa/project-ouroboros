import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ClaimBlock } from "@/components/claim";
import { Report } from "@/components/report";
import { Share } from "@/components/share";
import { conflictTitle, whoClashes } from "@/lib/format";
import { getConflict } from "@/lib/store";
import { KINDS, TOPICS } from "@/lib/types";
import { voteLine } from "@/lib/votes";

export const revalidate = 3600;
export const generateStaticParams = () => [];

type Props = { params: Promise<{ id: string }> };
const load = cache(async (id: string) => (/^\d{1,12}$/.test(id) ? getConflict(Number(id)) : null));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await load((await params).id);
  if (!found) return {};
  const title = conflictTitle(found.conflict);
  return { title, description: found.conflict.explanation, openGraph: { title, description: found.conflict.explanation, type: "article" } };
}

export default async function ConflictPage({ params }: Props) {
  const found = await load((await params).id);
  if (!found) notFound();
  const { conflict, related } = found;
  const votes = voteLine(conflict);

  return (
    <div className="page">
      <p className="reading-topic">{TOPICS[conflict.a.topic]}</p>
      <h1>{conflictTitle(conflict)}</h1>
      <p className="lede">{conflict.explanation}</p>
      <div className="sheet">
        <div className={`pair sides is-${conflict.type}`}>
          <ClaimBlock claim={conflict.a} answer={conflict.answers?.[0]} />
          <ClaimBlock claim={conflict.b} answer={conflict.answers?.[1]} />
        </div>
        <p className="votes"><strong>{KINDS[conflict.kind].label}.</strong> {KINDS[conflict.kind].about}</p>
        {votes && <p className="votes">{votes} An abstention counts as half a match.</p>}
      </div>
      <div className="actions">
        <Share text={conflict.question ? `${conflict.question} ${whoClashes(conflict)}.` : `${conflictTitle(conflict)}.`} photo={`/conflict/${conflict.id}/opengraph-image`} alt={`${conflictTitle(conflict)}: both claims side by side.`} filename={`ouroboros-${conflict.id}`} />
        <Report conflict={conflict.id} />
      </div>
      {related.length > 0 && (
        <section className="related">
          <h2>More between them</h2>
          {related.map((c) => (
            <Link key={c.id} href={`/conflict/${c.id}`} className={`is-${c.type}`}>
              <strong>{c.question ?? TOPICS[c.a.topic]}</strong>
              <span>{c.explanation}</span>
            </Link>
          ))}
        </section>
      )}
    </div>
  );
}
