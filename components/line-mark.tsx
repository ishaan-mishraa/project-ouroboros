import type { ConflictType } from "@/lib/types";

/** The line each kind of conflict is drawn with, small enough to sit beside text. */
export function LineMark({ type }: { type: ConflictType }) {
  return (
    <svg className={`line-mark is-${type}`} viewBox="0 0 28 14" aria-hidden="true">
      <path d={type === "dispute" ? "M2 10C9 4 19 4 26 10" : "M4 12C4 -2 24 -2 24 12"} />
    </svg>
  );
}
