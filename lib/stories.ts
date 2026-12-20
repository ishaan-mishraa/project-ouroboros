import type { Conflict, ConflictType, Topic } from "./types";

/** Conflicts about the same thing between the same actors. `lead` is the newest. */
export type Story = { id: number; type: ConflictType; topic: Topic; lead: Conflict; earlier: Conflict[] };

const GAP_DAYS = 45;
const when = (c: Conflict) => Date.parse(c.b.publishedAt);

const key = (c: Conflict) => (c.a.topic === "other" ? `one:${c.id}` : [c.kind, c.a.topic, ...[c.a.actor, c.b.actor].sort()].join("|"));

/** The same argument is often reported many times. It is told once, with its history behind it. */
export function groupStories(conflicts: Conflict[]): Story[] {
  const open = new Map<string, Conflict[]>();
  const done: Conflict[][] = [];
  for (const c of [...conflicts].sort((x, y) => when(x) - when(y) || x.id - y.id)) {
    const k = key(c);
    const group = open.get(k);
    if (group && when(c) - when(group.at(-1)!) <= GAP_DAYS * 86_400_000) group.push(c);
    else {
      const fresh = [c];
      open.set(k, fresh);
      done.push(fresh);
    }
  }
  return done
    .map((g): Story => {
      const [lead, ...earlier] = [...g].reverse() as [Conflict, ...Conflict[]];
      return { id: lead.id, type: lead.type, topic: lead.a.topic, lead, earlier };
    })
    .sort((x, y) => when(y.lead) - when(x.lead) || y.id - x.id);
}
