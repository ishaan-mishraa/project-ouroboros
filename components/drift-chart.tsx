import type { Drift } from "@/lib/drift";

const [W, H, L, R, T, B] = [760, 250, 44, 58, 26, 34];

/** One line: how alike two countries voted, year by year. */
export function DriftChart({ drift: { points, high, low }, label }: { drift: Drift; label: string }) {
  const [first, last] = [points[0]!, points.at(-1)!];
  const x = (year: number) => L + ((year - first.year) / (last.year - first.year)) * (W - L - R);
  const y = (value: number) => T + (1 - value / 100) * (H - T - B);
  // A gap of more than two years breaks the line instead of drawing over it.
  const path = points.map((p, i) => `${i && p.year - points[i - 1]!.year <= 2 ? "L" : "M"}${x(p.year).toFixed(1)} ${y(p.value).toFixed(1)}`).join("");
  const decades = Array.from({ length: 9 }, (_, i) => 1950 + i * 10).filter((d) => d % 20 === 0 && d > first.year + 3 && d < last.year - 8);
  return (
    <svg className="drift" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
      {[0, 50, 100].map((v) => <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} /><text x={L - 10} y={y(v) + 5} textAnchor="end">{v}%</text></g>)}
      {[first.year, ...decades, last.year].map((d) => <text key={d} x={x(d)} y={H - 6} textAnchor="middle">{d}</text>)}
      <path d={path} />
      {[high, low].map((p, i) => (
        <g key={i} className="drift-mark">
          <circle cx={x(p.year)} cy={y(p.value)} r="5" />
          <text x={x(p.year)} y={y(p.value) + (i ? 24 : -12)} textAnchor={x(p.year) > W - 120 ? "end" : x(p.year) < 90 ? "start" : "middle"}>{p.value}% in {p.year}</text>
        </g>
      ))}
    </svg>
  );
}
