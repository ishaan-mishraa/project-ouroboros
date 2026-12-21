import { DOTS, HEIGHT, place, WIDTH } from "@/lib/world";

export type Dot = { slug: string; name: string; tone: string; note?: string };

/** Every UN member as one dot in its place, coloured by the caller. */
export function VoteMap({ label, dots, named = [] }: { label: string; dots: Dot[]; named?: string[] }) {
  const spots = place(dots.map((d) => d.slug), 12.5);
  return (
    <svg className="world votes-map" viewBox={`28 -14 ${WIDTH - 52} ${HEIGHT + 20}`} role="img" aria-label={label}>
      <path className="world-land" d={DOTS} />
      {dots.map((d) => {
        const s = spots.get(d.slug);
        return s && <circle key={d.slug} className="vote-dot" cx={s.x} cy={s.y} r="5.6" style={{ fill: d.tone }}><title>{d.note ? `${d.name}: ${d.note}` : d.name}</title></circle>;
      })}
      <g className="world-names" aria-hidden="true">
        {dots.filter((d) => named.includes(d.slug)).map((d) => {
          const s = spots.get(d.slug);
          if (!s) return null;
          const left = s.x > WIDTH - 230;
          return <text key={d.slug} x={s.x + (left ? -11 : 11)} y={s.y + 7} textAnchor={left ? "end" : "start"}>{d.name}</text>;
        })}
      </g>
    </svg>
  );
}
