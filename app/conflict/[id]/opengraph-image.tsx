import { ImageResponse } from "next/og";
import { conflictTitle } from "@/lib/format";
import { getConflict } from "@/lib/store";

export const alt = "Two claims that conflict";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const revalidate = 86400;

const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const found = Number.isSafeInteger(id) ? await getConflict(id) : null;
  const c = found?.conflict;
  const line = c?.type === "dispute" ? "#2540a8" : "#b3202c";
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#dbe6de", color: "#12261e", padding: 60 }}>
        <div style={{ fontSize: 54, lineHeight: 1.08 }}>{c ? cut(conflictTitle(c), 90) : "Ouroboros"}</div>
        {c && (
          <div style={{ display: "flex", gap: 36 }}>
            {[c.a, c.b].map((s, i) => (
              <div key={i} style={{ display: "flex", flexDirection: "column", width: 522, background: "#f8fbf8", borderLeft: `8px solid ${line}`, padding: "26px 28px" }}>
                <div style={{ fontSize: 24, color: "#465c52" }}>{cut(c.answers?.[i] ? `${s.actorName}: ${c.answers[i]}` : s.actorName, 46)}</div>
                <div style={{ fontSize: 31, lineHeight: 1.25, marginTop: 10 }}>{cut(s.claim, 150)}</div>
              </div>
            ))}
          </div>
        )}
        <div style={{ fontSize: 28, color: "#1c5243" }}>ouroboros.ishaanm.dev</div>
      </div>
    ),
    size,
  );
}
