import { ImageResponse } from "next/og";
import { getPair } from "@/lib/then-and-now";

export const alt = "Two answers to one question, years apart";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const revalidate = 86400;

const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n).replace(/\s+\S*$/, "")}…` : s);

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const p = getPair((await params).id);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#dbe6de", color: "#12261e", padding: 56 }}>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 30, color: "#465c52" }}>{p?.actorName ?? "Ouroboros"}</div>
          <div style={{ fontSize: 52, lineHeight: 1.08, marginTop: 8 }}>{p?.question ?? "Then and now"}</div>
        </div>
        {p && (
          <div style={{ display: "flex", gap: 36 }}>
            {[p.then, p.now].map((s) => (
              <div key={s.year} style={{ display: "flex", flexDirection: "column", width: 526, background: "#f8fbf8", borderRadius: 14, padding: "22px 28px 26px" }}>
                <div style={{ fontSize: 64, lineHeight: 1, color: "#b3202c" }}>{String(s.year)}</div>
                <div style={{ fontSize: 28, lineHeight: 1.2, marginTop: 10 }}>{s.answer}</div>
                <div style={{ fontSize: 25, lineHeight: 1.3, marginTop: 12, color: "#465c52" }}>{`“${cut(s.quote, 128)}”`}</div>
              </div>
            ))}
          </div>
        )}
        <div style={{ fontSize: 28, color: "#1c5243" }}>ouroboros.ishaanm.dev/then-and-now</div>
      </div>
    ),
    size,
  );
}
