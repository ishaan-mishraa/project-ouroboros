import { z } from "zod";
import { NO_SLOT, takeSlot, visitorIp } from "@/lib/slots";
import { writer } from "@/lib/store";

const Body = z.object({ conflict: z.number().int().positive(), reason: z.enum(["same-event", "misread", "no-clash"]) });

export async function POST(request: Request) {
  if (!process.env.SUPABASE_SECRET_KEY) return Response.json({ error: "Reporting is off on this copy because no database is connected." }, { status: 503 });
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Choose what is wrong." }, { status: 400 });
  try {
    if (!(await takeSlot("report", visitorIp(request)))) return Response.json({ error: NO_SLOT }, { status: 429 });
    const db = writer();
    const { data } = await db.from("comparisons").select("id").eq("id", body.data.conflict).neq("verdict", "none").maybeSingle();
    if (!data) return Response.json({ error: "This conflict is no longer published." }, { status: 404 });
    const { error } = await db.from("reports").insert({ comparison: body.data.conflict, reason: body.data.reason });
    if (error) throw new Error(error.message);
    return Response.json({ ok: true });
  } catch (e) {
    console.error("report failed", e);
    return Response.json({ error: "The report was not saved. Try again in a minute." }, { status: 502 });
  }
}
