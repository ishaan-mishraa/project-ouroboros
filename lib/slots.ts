import "server-only";
import { createHash } from "node:crypto";
import { writer } from "./store";
import { visitorNetwork } from "./visitor";

const LIMITS = { check: [5, 60], compare: [3, 12], report: [10, 300] } as const;
export type SlotKind = keyof typeof LIMITS;

/** On Vercel this header is set by the platform and cannot be forged by the visitor. */
export const visitorIp = (request: Request) => request.headers.get("x-real-ip") ?? "unknown";

/** Takes one use of a feature. False when the visitor's or the site's daily allowance is gone. */
export async function takeSlot(kind: SlotKind, ip: string): Promise<boolean> {
  const [per_visitor, per_day] = LIMITS[kind];
  const visitor = createHash("sha256").update(`${process.env.CRON_SECRET}:${new Date().toISOString().slice(0, 10)}:${visitorNetwork(ip)}`).digest("hex").slice(0, 32);
  const { data, error } = await writer().rpc("take_slot", { kind, visitor, per_visitor, per_day });
  if (error) throw new Error(error.message);
  return data === true;
}

export const NO_SLOT = "The free daily allowance is used up. It resets at midnight UTC.";
