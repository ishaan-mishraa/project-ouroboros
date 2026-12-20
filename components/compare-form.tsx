"use client";

import { useState } from "react";
import { MAX_CHARS, MAX_PAGES, paginate, size, type CompareResult, type Doc, type Passage } from "@/lib/documents";
import { EXAMPLE } from "@/lib/example";
import { count } from "@/lib/format";
import { readFile } from "@/lib/read-file";

type Slot = { doc: Doc | null; text: string; error: string | null; reading: boolean };
const EMPTY: Slot = { doc: null, text: "", error: null, reading: false };
const LABELS = ["First document", "Second document"] as const;

const ready = (s: Slot): Doc | null => s.doc ?? (s.text.trim().length >= 100 ? { name: "Pasted text", pages: paginate(s.text) } : null);

export function CompareForm({ enabled }: { enabled: boolean }) {
  const [slots, setSlots] = useState<[Slot, Slot]>([EMPTY, EMPTY]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ docs: Doc[]; data: CompareResult } | null>(null);

  const change = (i: 0 | 1, next: Partial<Slot>) => setSlots((s) => s.map((x, j) => (j === i ? { ...x, ...next } : x)) as [Slot, Slot]);

  async function choose(i: 0 | 1, file: File | undefined) {
    if (!file) return;
    change(i, { reading: true, error: null, doc: null });
    try {
      const doc = await readFile(file);
      if (size(doc) > MAX_CHARS) throw new Error(`This document has ${size(doc).toLocaleString("en-GB")} characters. The limit is ${MAX_CHARS.toLocaleString("en-GB")}.`);
      change(i, { doc, reading: false });
    } catch (e) {
      change(i, { error: (e as Error).message, reading: false });
    }
  }

  async function compare(docs: Doc[]) {
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/compare", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ documents: docs }) });
      const body = await res.json();
      if (res.ok) setResult({ docs, data: body });
      else setError(body.error);
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  const docs = slots.map(ready).filter((d) => d !== null);

  return (
    <>
      <form className="compare" onSubmit={(e) => { e.preventDefault(); if (docs.length) compare(docs); }}>
        <div className="documents">
          {([0, 1] as const).map((i) => {
            const s = slots[i];
            return (
              <fieldset key={i}>
                <legend>{LABELS[i]}{i === 1 && <span> (optional)</span>}</legend>
                {s.doc ? (
                  <p className="chosen"><strong>{s.doc.name}</strong><span>{count(s.doc.pages.length, "page")}</span><button type="button" onClick={() => change(i, EMPTY)}>Remove</button></p>
                ) : (
                  <>
                    <label className="file">
                      <input type="file" accept=".pdf,.txt,.md,application/pdf,text/plain" disabled={s.reading} onChange={(e) => choose(i, e.target.files?.[0])} />
                      <span>{s.reading ? "Reading…" : "Choose a PDF or text file"}</span>
                    </label>
                    <label>
                      <span className="sr-only">Or paste the text of the {LABELS[i].toLowerCase()}</span>
                      <textarea rows={5} value={s.text} maxLength={MAX_CHARS} onChange={(e) => change(i, { text: e.target.value })} placeholder="Or paste the text" />
                    </label>
                  </>
                )}
                {s.error && <p className="error" role="alert">{s.error}</p>}
              </fieldset>
            );
          })}
        </div>
        <div className="actions">
          <button type="submit" className="button" disabled={busy || !enabled || !docs.length}>{busy ? "Comparing…" : docs.length === 1 ? "Check for contradictions" : "Compare"}</button>
          <button type="button" className="button quiet" disabled={busy || !enabled} onClick={() => compare(EXAMPLE)}>Try an example</button>
        </div>
        <p className="note">Your files stay in your browser. Their text is read by Google’s Gemini and is not saved here, so do not use confidential documents. Up to {MAX_PAGES} pages each.</p>
        {!enabled && <p className="note">Comparing is off on this copy because no keys are set.</p>}
      </form>
      <div aria-live="polite">
        {busy && <p className="lede">Reading every clause and checking the close ones twice. This can take a minute.</p>}
        {error && <p className="error">{error}</p>}
        {result && <Result docs={result.docs} data={result.data} />}
      </div>
    </>
  );
}

function Result({ docs, data }: { docs: Doc[]; data: CompareResult }) {
  const [copied, setCopied] = useState(false);
  const n = data.conflicts.length;
  const cite = (p: Passage) => `${docs[p.doc]?.name}, page ${p.page}: "${p.quote}"`;

  async function copy() {
    const text = data.conflicts.map((c, i) => `${i + 1}. ${c.explanation}\n   ${cite(c.a)}\n   ${cite(c.b)}`).join("\n\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy the results", text);
    }
  }

  return (
    <section className="compare-result">
      <div className="latest-head">
        <h2>{n ? `${count(n, "contradiction")} found` : "No contradictions found"}</h2>
        {n > 0 && <button type="button" className="button quiet" onClick={copy}>{copied ? "Copied" : "Copy results"}</button>}
      </div>
      <p className="note">{count(data.passages, "statement")} checked. {n ? "Read each one in the document before you act on it." : "Something may still have been missed, so this does not replace reading the documents."}</p>
      {data.conflicts.map((c, i) => (
        <article key={i}>
          <p>{c.explanation}</p>
          <div className="pair sides is-dispute">
            <Quoted docs={docs} p={c.a} />
            <Quoted docs={docs} p={c.b} />
          </div>
        </article>
      ))}
    </section>
  );
}

function Quoted({ docs, p }: { docs: Doc[]; p: Passage }) {
  return (
    <blockquote>
      <p className="claim-text">{p.quote}</p>
      <footer className="claim-source">{docs[p.doc]?.name}, page {p.page}</footer>
    </blockquote>
  );
}
