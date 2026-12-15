import { timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";
import { collect } from "@/lib/collect";

export const maxDuration = 300;

/** Vercel Cron sends CRON_SECRET as a bearer token. Nobody else can start a run. */
function authorised(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function GET(request: Request) {
  if (!authorised(request)) return Response.json({ error: "Not authorised." }, { status: 401 });
  try {
    const result = await collect();
    revalidatePath("/", "layout");
    return Response.json(result);
  } catch (e) {
    console.error("collect failed", e);
    return Response.json({ error: "The run failed. See the runs table." }, { status: 500 });
  }
}
