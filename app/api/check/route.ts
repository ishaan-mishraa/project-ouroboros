import { z } from "zod";
import { checkStatement } from "@/lib/check";
import { canCheck } from "@/lib/store";

export const maxDuration = 60;

const Body = z.object({ statement: z.string().trim().min(15).max(400), actor: z.string().trim().max(80).default("") });

export async function POST(request: Request) {
  if (!canCheck()) return Response.json({ error: "Checking is off because no database is connected." }, { status: 503 });
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Enter a statement between 15 and 400 characters." }, { status: 400 });

  // On Vercel this header is set by the platform and cannot be forged by the visitor.
  const ip = request.headers.get("x-real-ip") ?? "unknown";
  try {
    const result = await checkStatement(body.data.statement, body.data.actor, ip);
    if (!result) return Response.json({ error: "The free daily allowance is used up. It resets at midnight UTC." }, { status: 429 });
    return Response.json(result);
  } catch (e) {
    console.error("check failed", e);
    return Response.json({ error: "The check did not finish. Try again in a minute." }, { status: 502 });
  }
}
