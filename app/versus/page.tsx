import type { Metadata } from "next";
import Link from "next/link";
import { ClaimBlock } from "@/components/claim";
import { DriftChart } from "@/components/drift-chart";
import { LineMark } from "@/components/line-mark";
import { drift } from "@/lib/drift";
import { conflictTitle, withThe } from "@/lib/format";
import { getActor, listActors } from "@/lib/store";
import { groupStories } from "@/lib/stories";
import { TOPICS, type Topic } from "@/lib/types";
import { VOTE_YEAR, voteLikeness } from "@/lib/votes";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

async function chosen(searchParams: Props["searchParams"]) {
  const raw = await searchParams;
  const actors = await listActors();
  const pick = (v: string) => actors.find((x) => x.slug === v);
  const a = pick(one(raw.a));
  const b = pick(one(raw.b));
  return { actors, a, b: b?.slug === a?.slug ? undefined : b };
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { a, b } = await chosen(searchParams);
  return { title: a && b ? `${a.name} and ${b.name}` : "Side by side", description: "Put two countries side by side: where they clash, how they vote, and what each says on the same topics." };
}

export default async function VersusPage({ searchParams }: Props) {
  const { actors, a, b } = await chosen(searchParams);
  const [left, right] = a && b ? await Promise.all([getActor(a.slug), getActor(b.slug)]) : [null, null];
  const stories = a && b && left ? groupStories(left.conflicts.filter((c) => [c.a.actor, c.b.actor].includes(b.slug))) : [];
  const likeness = a && b ? voteLikeness(a.slug, b.slug) : null;
  const history = a && b ? drift(a.slug, b.slug) : null;
  const shared = left && right ? ([...new Set(left.claims.map((c) => c.topic))].filter((t) => t !== "other" && right.claims.some((c) => c.topic === t)) as Topic[]) : [];

  return (
    <div className="page wide">
      <h1>{a && b ? `${a.name} and ${b.name}` : "Side by side"}</h1>
      <form className="search" action="/versus">
        {([["a", a], ["b", b]] as const).map(([name, value], i) => (
          <label key={name}>
            <span className="sr-only">{i ? "Second country" : "First country"}</span>
            <select name={name} defaultValue={value?.slug ?? ""} required>
              <option value="" disabled>{i ? "Second country" : "First country"}</option>
              {actors.map((x) => <option key={x.slug} value={x.slug}>{x.name}</option>)}
            </select>
          </label>
        ))}
        <button type="submit" className="button">Compare</button>
      </form>

      {a && b && left && right ? (
        <>
          {likeness !== null && (
            <div className="likeness">
              <p>At the UN General Assembly in {VOTE_YEAR}, the votes of {withThe(a.name)} and {withThe(b.name)} matched <strong>{likeness}%</strong>.</p>
              <div role="img" aria-label={`${likeness} out of 100`}><span style={{ width: `${likeness}%` }} /></div>
            </div>
          )}
          {history && (
            <section className="history">
              <h2>{history.points.at(-1)!.value >= history.points[0]!.value ? "Closer than they began" : "Further apart than they began"}</h2>
              <p>How alike they have voted at the UN since {history.points[0]!.year}.</p>
              <DriftChart drift={history} label={`From ${history.points[0]!.value}% alike in ${history.points[0]!.year} to ${history.points.at(-1)!.value}% in ${history.points.at(-1)!.year}. Most alike in ${history.high.year}, at ${history.high.value}%, and least in ${history.low.year}, at ${history.low.value}%.`} />
            </section>
          )}
          <section className="related">
            <h2>{stories.length ? "Where they clash" : "No clash between them on record"}</h2>
            {stories.map((s) => (
              <Link key={s.id} href={`/conflict/${s.id}`} className={`is-${s.type}`}>
                <strong><LineMark type={s.type} /> {conflictTitle(s.lead)}</strong>
                <span>{s.lead.explanation}</span>
              </Link>
            ))}
          </section>
          {shared.map((t) => (
            <section key={t} className="versus">
              <h2>{TOPICS[t]}</h2>
              {[left, right].map((side) => (
                <div key={side.name}>{side.claims.filter((c) => c.topic === t).slice(0, 3).map((c) => <ClaimBlock key={c.id} claim={c} />)}</div>
              ))}
            </section>
          ))}
          {!shared.length && <p className="lede">They have not spoken on the same topic yet.</p>}
        </>
      ) : (
        <p className="lede">Choose two to see where they clash, how alike they vote at the UN, and what each says on the same topics.</p>
      )}
    </div>
  );
}
