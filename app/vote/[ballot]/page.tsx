import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { HeadToHead } from "@/components/head-to-head";
import { Share } from "@/components/share";
import { VoteMap } from "@/components/vote-map";
import { decode, encodeSet, headline, matches } from "@/lib/ballot";
import { withThe } from "@/lib/format";

type Props = { params: Promise<{ ballot: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { ballot } = await params;
  const answers = decode(ballot);
  if (!answers) return {};
  const title = `I vote like ${withThe(headline(matches(answers)).name)} at the UN`;
  const description = `${answers.length} real UN votes. Which country votes like you?`;
  return { title, description, robots: { index: false }, openGraph: { title, description, type: "website" } };
}

export default async function ResultPage({ params }: Props) {
  const { ballot } = await params;
  const answers = decode(ballot);
  if (!answers) notFound();
  const all = matches(answers);
  const best = all[0]!;
  const star = headline(all);
  const low = all.at(-1)!;
  const least = [...all].reverse();
  const shade = (score: number) => `color-mix(in oklab, var(--deep) ${Math.round(((score - low.score) / Math.max(1, best.score - low.score)) * 100)}%, #f0cf6d)`;

  return (
    <div className="page wide result">
      <p className="reading-topic">{answers.length} real votes at the UN</p>
      <h1>You vote like {withThe(star.name)}</h1>
      <p className="lede">{star.score}% the same. {star === best ? "No country is closer to you." : `Of all 193 members, the closest is ${withThe(best.name)}, at ${best.score}%.`} The furthest is {withThe(low.name)}, at {low.score}%.</p>
      <div className="actions">
        <Share
          text={`I vote like ${withThe(star.name)} at the UN. Who do you vote like?`}
          label="Share your result"
          photo={`/vote/${ballot}/card`}
          alt={`At the UN, I vote like ${withThe(star.name)}, ${star.score}% the same.`}
          filename={`i-vote-like-${star.slug}`}
          extra={{ label: `Show my ${answers.length} votes on the photo`, note: "Anyone who opens your link can see them. To keep them private, send only the photo.", photo: `/vote/${ballot}/card?votes=1` }}
        />
        <Link className="button quiet" href="/vote">Vote on a new set</Link>
        <Link href={`/vote?same=${encodeSet(answers.map((a) => a.q))}`}>Vote on these same {answers.length}</Link>
      </div>
      <VoteMap label={`Countries shaded by how much they vote like you, from ${low.name} at ${low.score}% to ${best.name} at ${best.score}%.`} dots={all.map((m) => ({ slug: m.slug, name: m.name, tone: shade(m.score), note: `${m.score}%` }))} named={[star.slug, low.slug]} />
      <p className="scale"><span>Least like you</span><i /><span>Most like you</span></p>
      <div className="ranks">
        {([["Votes most like you", all.slice(0, 5)], ["Votes least like you", least.slice(0, 5)]] as const).map(([name, rows]) => (
          <section key={name}>
            <h2>{name}</h2>
            <ol>{rows.map((m) => <li key={m.slug}><span>{m.name}</span><i><b style={{ width: `${m.score}%`, background: shade(m.score) }} /></i><strong>{m.score}%</strong></li>)}</ol>
          </section>
        ))}
      </div>
      <HeadToHead answers={answers} start="india" />
      <p className="note source">
        The same vote counts as a match and an abstention against a yes or no as half. Votes a country missed are left out, and countries that missed more than three in ten are not ranked. The headline is the closest country among the 68 best known. On a tie, the larger one comes first. Nothing you choose is saved: your votes are only in this page’s address. The votes were held between 2017 and 2024.
      </p>
    </div>
  );
}
