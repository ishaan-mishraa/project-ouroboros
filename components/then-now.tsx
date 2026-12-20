import type { Pair, PairBrief, Said } from "@/lib/then-and-now";

const THE = /^(Soviet|Central)/;

function Side({ said, context }: { said: Said; context: boolean }) {
  const who = [said.speaker, said.as && `${said.speaker ? "speaking" : "Speaking"} for ${THE.test(said.as) ? "the " : ""}${said.as}`].filter(Boolean).join(", ");
  return (
    <figure>
      <figcaption><strong>{said.year}</strong> {said.answer}</figcaption>
      <blockquote>“{said.quote}”</blockquote>
      {who && <p className="claim-source">{who}</p>}
      {context && (said.before || said.after) && (
        <details>
          <summary>Read it in context</summary>
          <p>{said.before} <mark>{said.quote}</mark> {said.after}</p>
        </details>
      )}
    </figure>
  );
}

/** Two answers to one question, years apart, in the speakers' own words. */
export function ThenNow({ pair, context = false }: { pair: Pair | PairBrief; context?: boolean }) {
  return (
    <div className="then-now">
      <Side said={pair.then} context={context} />
      {pair.between && <p className="between">{pair.between}</p>}
      <Side said={pair.now} context={context} />
    </div>
  );
}
