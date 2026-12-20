import type { Metadata } from "next";
import Link from "next/link";
import { ClaimBlock } from "@/components/claim";
import { listActors, searchClaims } from "@/lib/store";
import { TOPIC_IDS, TOPICS } from "@/lib/types";

export const metadata: Metadata = { title: "Search the record", description: "Search everything governments have said and done since the record began." };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim().slice(0, 100) ?? "";

export default async function RecordPage({ searchParams }: Props) {
  const raw = await searchParams;
  const actors = await listActors();
  const q = one(raw.q);
  const actor = actors.some((a) => a.slug === one(raw.actor)) ? one(raw.actor) : "";
  const topic = (TOPIC_IDS as string[]).includes(one(raw.topic)) ? one(raw.topic) : "";
  const page = Math.min(Math.max(Number.parseInt(one(raw.page), 10) || 1, 1), 200);
  const { claims, more } = await searchClaims({ q, actor, topic, page });
  const href = (n: number) => `/record?${new URLSearchParams({ ...(q && { q }), ...(actor && { actor }), ...(topic && { topic }), page: String(n) })}`;

  return (
    <div className="page wide">
      <h1>Search the record</h1>
      <form className="search" action="/record">
        <label><span className="sr-only">Words in the claim</span><input name="q" defaultValue={q} maxLength={100} placeholder="ceasefire, tariffs, nuclear…" /></label>
        <label>
          <span className="sr-only">Who</span>
          <select name="actor" defaultValue={actor}>
            <option value="">Everyone</option>
            {actors.map((a) => <option key={a.slug} value={a.slug}>{a.name}</option>)}
          </select>
        </label>
        <label>
          <span className="sr-only">Topic</span>
          <select name="topic" defaultValue={topic}>
            <option value="">All topics</option>
            {TOPIC_IDS.map((t) => <option key={t} value={t}>{TOPICS[t]}</option>)}
          </select>
        </label>
        <button type="submit" className="button">Search</button>
      </form>
      {claims.length ? (
        <div className="claims">{claims.map((c) => <ClaimBlock key={c.id} claim={c} />)}</div>
      ) : (
        <p className="lede">No claim matches. Try fewer words, or choose everyone.</p>
      )}
      {(page > 1 || more) && (
        <nav className="pages" aria-label="Pages">
          {page > 1 && <Link href={href(page - 1)}>Newer claims</Link>}
          {more && <Link href={href(page + 1)}>Older claims</Link>}
        </nav>
      )}
    </div>
  );
}
