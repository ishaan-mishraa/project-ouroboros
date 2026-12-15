import { ImageResponse } from "next/og";
import { buildRing, VIEW } from "@/lib/ring";
import { getOverview } from "@/lib/store";

export const alt = "Ouroboros: where governments contradict each other, and themselves";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const revalidate = 86400;

export default async function Image() {
  const { claims, conflicts } = await getOverview();
  const { segments, links, head } = buildRing(claims, conflicts);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", background: "#dbe6de", color: "#12261e", paddingLeft: 64 }}>
        <div style={{ display: "flex", flexDirection: "column", width: 480 }}>
          <div style={{ fontSize: 34 }}>Ouroboros</div>
          <div style={{ fontSize: 58, lineHeight: 1.08, marginTop: 24 }}>Where governments contradict each other, and themselves</div>
        </div>
        <svg width="640" height="487" viewBox={VIEW}>
          {links.map((l) => <path key={l.id} d={l.path} fill="none" stroke={l.type === "dispute" ? "#2540a8" : "#b3202c"} strokeWidth="4" />)}
          {segments.map((s, i) => <path key={s.slug} d={s.path} fill={i % 2 ? "#37796a" : "#1c5243"} />)}
          <g transform={head}>
            <path fill="#1c5243" d="M-2 -15C14 -31 44 -31 70 -13C58 -8 46 -5 34 -1C46 3 56 8 64 16C42 29 14 28 -2 15Z" />
            <circle cx="31" cy="-14" r="4" fill="#dbe6de" />
          </g>
        </svg>
      </div>
    ),
    size,
  );
}
