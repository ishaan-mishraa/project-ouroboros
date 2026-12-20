import { z } from "zod";
import { compareDocuments } from "@/lib/compare";
import { MAX_CHARS, MAX_PAGES, size } from "@/lib/documents";
import { NO_SLOT, takeSlot, visitorIp } from "@/lib/slots";
import { canCheck } from "@/lib/store";

export const maxDuration = 180;

const Document = z
  .object({ name: z.string().trim().min(1).max(120), pages: z.array(z.string()).min(1).max(MAX_PAGES) })
  .refine((d) => size(d) <= MAX_CHARS && size(d) >= 100);
const Body = z.object({ documents: z.array(Document).min(1).max(2) });

export async function POST(request: Request) {
  if (!canCheck()) return Response.json({ error: "Comparing is off on this copy because no keys are set." }, { status: 503 });
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: `Each document needs some text, at most ${MAX_PAGES} pages and ${MAX_CHARS.toLocaleString("en-GB")} characters.` }, { status: 400 });
  try {
    if (!(await takeSlot("compare", visitorIp(request)))) return Response.json({ error: NO_SLOT }, { status: 429 });
    return Response.json(await compareDocuments(body.data.documents));
  } catch (e) {
    console.error("compare failed", (e as Error).message.slice(0, 300));
    return Response.json({ error: "The comparison did not finish. The model may be busy. Try again in a few minutes." }, { status: 502 });
  }
}
