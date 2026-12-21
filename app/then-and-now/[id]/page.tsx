import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Share } from "@/components/share";
import { ThenNow } from "@/components/then-now";
import { getPair, PAIRS } from "@/lib/then-and-now";

export const dynamicParams = false;
export const generateStaticParams = () => PAIRS.map(({ id }) => ({ id }));

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = getPair((await params).id);
  if (!p) return {};
  const title = `${p.actorName}: ${p.question}`;
  const description = `${p.then.year}: ${p.then.answer}. ${p.now.year}: ${p.now.answer}.`;
  return { title, description, openGraph: { title, description, type: "article" } };
}

export default async function PairPage({ params }: Props) {
  const pair = getPair((await params).id);
  if (!pair) notFound();
  const at = PAIRS.indexOf(pair);
  const own = PAIRS.filter((p) => p.actor === pair.actor && p !== pair);
  const rest = [...PAIRS.slice(at + 1), ...PAIRS.slice(0, at)].filter((p) => p.actor !== pair.actor);

  return (
    <div className="page">
      <p className="reading-topic">{pair.actorName}</p>
      <h1>{pair.question}</h1>
      <div className="sheet"><ThenNow pair={pair} context /></div>
      <div className="actions"><Share text={`${pair.actorName}: ${pair.question} ${pair.then.year}: ${pair.then.answer}. ${pair.now.year}: ${pair.now.answer}.`} photo={`/then-and-now/${pair.id}/opengraph-image`} alt={`${pair.question} Answers from ${pair.then.year} and ${pair.now.year}.`} filename={pair.id} /><Link href="/then-and-now">See all {PAIRS.length}</Link></div>
      <p className="note source">
        From speeches at the UN General Debate, in the <a href="https://doi.org/10.7910/DVN/0TJX8Y">UN General Debate Corpus</a>. Both quotes were checked word for word against it. Many speeches reach us in the UN’s English translation.
      </p>
      <section className="related">
        <h2>More</h2>
        {[...own, ...rest].slice(0, 4).map((p) => (
          <Link key={p.id} href={`/then-and-now/${p.id}`}><strong>{p.question}</strong><span>{p.actorName}, {p.then.year} and {p.now.year}</span></Link>
        ))}
      </section>
    </div>
  );
}
