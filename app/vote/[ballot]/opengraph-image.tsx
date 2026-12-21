import { ImageResponse } from "next/og";
import { decode, headline, matches, PER_BALLOT, WELL_KNOWN } from "@/lib/ballot";
import { withThe } from "@/lib/format";

export const alt = "Which country votes like you at the UN?";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ ballot: string }> }) {
  const { ballot } = await params;
  const answers = decode(ballot);
  const all = answers ? matches(answers) : [];
  const best = all.length ? headline(all) : undefined;
  const top = all.filter((m) => WELL_KNOWN.includes(m.name)).slice(0, 4);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#123a2f", color: "#ffffff", padding: 60 }}>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 40, color: "#c9dcd1" }}>{best ? "At the UN, I vote like" : `${PER_BALLOT} real UN votes`}</div>
          <div style={{ fontSize: best && best.name.length > 18 ? 84 : 112, lineHeight: 1.02, marginTop: 6, color: "#f2d479" }}>{best ? withThe(best.name) : "How would you vote?"}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {top.map((m) => (
            <div key={m.slug} style={{ display: "flex", alignItems: "center", fontSize: 30 }}>
              <div style={{ width: 380 }}>{m.name}</div>
              <div style={{ display: "flex", width: 560, height: 18, borderRadius: 9, background: "#2a5a4b" }}><div style={{ width: `${m.score}%`, height: 18, borderRadius: 9, background: "#f2d479" }} /></div>
              <div style={{ marginLeft: 24 }}>{`${m.score}%`}</div>
            </div>
          ))}
        </div>
        <div style={{ fontSize: 32, color: "#c9dcd1" }}>Who do you vote like? ouroboros.ishaanm.dev/vote</div>
      </div>
    ),
    size,
  );
}
