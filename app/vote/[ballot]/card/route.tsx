import { ImageResponse } from "next/og";
import { CHOICE_NAME, decode, headline, matches, QUESTIONS, type Match } from "@/lib/ballot";
import { withThe } from "@/lib/format";
import { DOTS, HEIGHT, place, WIDTH } from "@/lib/world";

const [LOW, HIGH] = [[70, 112, 97], [255, 218, 120]] as const; // a dim green for the least alike, gold for the most
const TONE: Record<string, string> = { y: "#8fd0b4", n: "#ff9a8f", a: "#f2d479" };

function Row({ m }: { m: Match }) {
  return (
    <div style={{ display: "flex", alignItems: "center", fontSize: 32, height: 50 }}>
      <div style={{ width: 330 }}>{m.name}</div>
      <div style={{ display: "flex", width: 500, height: 18, borderRadius: 9, background: "#2a5a4b" }}><div style={{ width: `${m.score}%`, height: 18, borderRadius: 9, background: "#f2d479" }} /></div>
      <div style={{ display: "flex", justifyContent: "flex-end", width: 110 }}>{`${m.score}%`}</div>
    </div>
  );
}

/** A tall photo of a result, for posts and stories. The votes are on it only when asked for. */
export async function GET(request: Request, { params }: { params: Promise<{ ballot: string }> }) {
  const { ballot } = await params;
  const answers = decode(ballot);
  if (!answers) return new Response("Not a ballot", { status: 404 });
  const withVotes = new URL(request.url).searchParams.get("votes") === "1";
  const all = matches(answers);
  const [star, low, best] = [headline(all), all.at(-1)!, all[0]!];
  const spots = place(all.map((m) => m.slug), 12.5);
  const shade = (score: number) => {
    const t = ((score - low.score) / Math.max(1, best.score - low.score)) ** 2.4; // most countries sit near the top, so spread them out
    return `rgb(${LOW.map((c, i) => Math.round(c + (HIGH[i]! - c) * t)).join(",")})`;
  };
  const name = withThe(star.name);
  const s = spots.get(star.slug);

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#123a2f", color: "#ffffff", padding: "64px 70px" }}>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 42, color: "#c9dcd1" }}>At the UN, I vote like</div>
          <div style={{ fontSize: name.length > 16 ? 84 : 124, lineHeight: 1.05, color: "#f2d479" }}>{name}</div>
          <div style={{ fontSize: 34, color: "#c9dcd1", marginTop: 8 }}>{`${star.score}% the same, and ${low.score}% like ${withThe(low.name)}`}</div>
        </div>
        <svg width="940" height="444" viewBox={`8 -14 ${WIDTH} ${HEIGHT + 20}`}>
          <path d={DOTS} fill="none" stroke="#2f6757" strokeWidth="3.6" strokeLinecap="round" />
          {all.map((m) => {
            const p = spots.get(m.slug);
            return p ? <circle key={m.slug} cx={p.x} cy={p.y} r="5.4" fill={shade(m.score)} /> : null;
          })}
          {s ? <circle cx={s.x} cy={s.y} r="12" fill="none" stroke="#ffffff" strokeWidth="3" /> : null}
        </svg>
        {withVotes ? (
          <div style={{ display: "flex", flexWrap: "wrap", width: 940 }}>
            {answers.map(({ q, choice }, i) => (
              <div key={q} style={{ display: "flex", justifyContent: "space-between", width: 450, marginRight: i % 2 ? 0 : 40, height: 50, fontSize: 25, borderTop: "1px solid #2a5a4b", alignItems: "center" }}>
                <div>{QUESTIONS[q]!.title}</div>
                <div style={{ color: TONE[choice]! }}>{CHOICE_NAME[choice]!}</div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 28, color: "#c9dcd1", marginBottom: 8 }}>Votes most like me</div>
            {all.slice(0, 5).map((m) => <Row key={m.slug} m={m} />)}
          </div>
        )}
        <div style={{ display: "flex", flexDirection: "column", fontSize: 34 }}>
          <div>Which country votes like you?</div>
          <div style={{ color: "#f2d479" }}>ouroboros.ishaanm.dev/vote</div>
        </div>
      </div>
    ),
    { width: 1080, height: 1350, headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" } },
  );
}
