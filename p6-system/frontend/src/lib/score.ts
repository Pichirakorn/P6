import type { Tone } from "@/types/overview";

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

// Average of a rating question: sum of (score × people who chose it) divided by the people who answered.
// People who skipped are left out, not counted as 0. counts[0] is the number of people who chose score 1.
export function ratingAverage(counts: number[]): number | null {
  const answered = sum(counts);
  if (answered === 0) return null;
  return counts.reduce((total, people, index) => total + people * (index + 1), 0) / answered;
}

export function answeredCount(counts: number[]): number {
  return sum(counts);
}

// Below the middle of the scale (3 on a 1–5 scale) counts as low.
export function isLowAverage(average: number | null, levels: number): boolean {
  return average !== null && average < (levels + 1) / 2;
}

// Colour of a score: the 5-step palette (orange to green) spread over the scale, so 3- and 4-level questions use it too.
export function scoreTone(score: number, levels: number): Tone {
  if (levels <= 1) return 5;
  return (1 + Math.round(((score - 1) * 4) / (levels - 1))) as Tone;
}
