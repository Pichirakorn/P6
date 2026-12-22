import type { CSSProperties } from "react";

// An average as circles that fill up (Figma 12): 2.23 of 5 = two full, a quarter of the third, two empty.
// Decorative: show the number next to it.
export function ScoreMeter({ value, max }: { value: number; max: number }) {
  return (
    <span aria-hidden="true" className="score-meter">
      {Array.from({ length: max }, (_, index) => {
        const fill = Math.min(Math.max(value - index, 0), 1);
        return <i key={index} style={{ "--fill": `${Math.round(fill * 100)}%` } as CSSProperties} />;
      })}
    </span>
  );
}
