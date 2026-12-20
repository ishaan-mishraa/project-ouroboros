"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import type { PairBrief } from "@/lib/then-and-now";
import { ThenNow } from "./then-now";
import { ViewSwitch } from "./view-switch";
import { World, type MapPlace } from "./world";
import { Years } from "./years";

const VIEWS = [["years", "Years"], ["map", "Map"]] as const;

export function ThenExplorer({ pairs, first, children }: { pairs: PairBrief[]; first: string; children: React.ReactNode }) {
  const [view, setView] = useState<"years" | "map">("years");
  const [country, setCountry] = useState("");
  const [picked, setPicked] = useState(first);
  const [seen, setSeen] = useState([first]);
  const reading = useRef<HTMLElement>(null);

  const countries = useMemo(() => {
    const all = new Map<string, MapPlace>();
    for (const p of pairs) all.set(p.actor, { slug: p.actor, name: p.actorName, size: (all.get(p.actor)?.size ?? 0) + 1 });
    return [...all.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [pairs]);
  const shown = useMemo(() => (country ? pairs.filter((p) => p.actor === country) : pairs), [pairs, country]);
  const listed = useMemo(() => [...shown].sort((a, b) => a.actorName.localeCompare(b.actorName) || a.then.year - b.then.year), [shown]);
  const current = shown.find((p) => p.id === picked) ?? shown[0]!;

  const pick = (id: string) => { setSeen((s) => [...s, id]); setPicked(id); };
  const choose = (slug: string) => {
    setCountry(slug);
    const own = pairs.find((p) => p.actor === slug);
    if (own && current.actor !== slug) pick(own.id);
  };
  /** Goes through every pair before any comes round again. */
  const surprise = () => {
    const fresh = pairs.filter((p) => !seen.includes(p.id));
    const left = fresh.length ? fresh : pairs.filter((p) => p.id !== current.id);
    if (!fresh.length) setSeen([]);
    setCountry("");
    pick(left[Math.floor(Math.random() * left.length)]!.id);
  };
  const fromList = (id: string) => {
    pick(id);
    const instant = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    reading.current?.scrollIntoView({ block: "start", behavior: instant ? "auto" : "smooth" });
  };

  return (
    <>
      <div className="stage then">
        <div className="stage-ring">
          {children}
          <div className="stage-tools">
            <ViewSwitch label="View" options={VIEWS} value={view} onChange={setView} />
            <label>
              <span className="sr-only">Country</span>
              <select value={country} onChange={(e) => choose(e.target.value)}>
                <option value="">All countries</option>
                {countries.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
              </select>
            </label>
          </div>
          {view === "years"
            ? <Years pairs={shown} selected={current} onSelect={pick} />
            : <World label="Countries with a then and now. Choose one to read it." places={countries} active={[current.actor]} onPick={choose} />}
        </div>
        <section className="reading" aria-live="polite" aria-label="Then and now" ref={reading}>
          <div className="reading-body" key={current.id}>
            <p className="reading-topic">{current.actorName}</p>
            <h2>{current.question}</h2>
            <ThenNow pair={current} />
            <div className="reading-more"><Link href={`/then-and-now/${current.id}`}>Open and share</Link></div>
          </div>
          <div className="pager">
            <button type="button" className="button" onClick={surprise}>Show me another</button>
            {country && shown.length > 1 && (
              <button type="button" onClick={() => pick(shown[(shown.indexOf(current) + 1) % shown.length]!.id)}>Next from {current.actorName}</button>
            )}
          </div>
        </section>
      </div>
      <section className="index" aria-labelledby="index-title">
        <h2 id="index-title">{country ? current.actorName : "All of them"}</h2>
        <ul className="questions">
          {listed.map((p) => (
            <li key={p.id}>
              <button type="button" aria-pressed={p.id === current.id} onClick={() => fromList(p.id)}>
                <span>{p.actorName}, {p.then.year} and {p.now.year}</span>
                <strong>{p.question}</strong>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
