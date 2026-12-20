import type { CSSProperties } from "react";

// How full the status dot is. The same scale is used for surveys, rounds and issues:
// empty = not started (draft), half = in progress, full = done or in use.
// A number (0–100) fills that share, for statuses with more steps (issues: 35% approved, 65% sent).
export type StatusFill = "empty" | "half" | "full";

// Dot plus label, so the status reads from the shape as well as the text.
export function StatusLabel({ fill, label }: { fill: StatusFill | number; label: string }) {
  const partial = typeof fill === "number";
  return (
    <span className="status">
      <span
        aria-hidden="true"
        className={`status-dot ${partial ? "is-part" : `is-${fill}`}`}
        style={partial ? ({ "--fill": `${fill}%` } as CSSProperties) : undefined}
      />
      {label}
    </span>
  );
}
