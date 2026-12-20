import type { RoundAnswers } from "@/types/results";

// Sample answer counts per round (by round id) until the API is connected.
// "นักศึกษา ปลายภาค 1/2569" follows Figma frame 09 and the rating questions of "นักศึกษา ต้นภาค 1/2569" follow the
// report in frame 14 (answered, skipped, average); the rest is made up to fit the respondent counts
// (mocks/rounds.ts). Required questions (ข้อ 1, 3 and 5) add up to every respondent; the rest may have skips.
// The dashboard averages (mocks/overview.ts) are computed from these counts.
export const roundAnswersMock: Record<string, RoundAnswers> = {
  "student-2569-1-end": {
    counts: {
      "cs2-q1": [0, 1, 2, 6, 3],
      "cs2-q2": [0, 2, 4, 4, 1],
      "cs2-q3": [0, 0, 2, 6, 4],
      "cs2-q4": [1, 3, 5, 2, 1],
      "cs2-q5": [4, 3, 3, 2],
    },
  },
  "student-2569-1-start": {
    counts: {
      "cs2-q1": [0, 1, 5, 4, 4],
      "cs2-q2": [2, 3, 5, 2, 1],
      "cs2-q3": [0, 0, 3, 7, 4],
      "cs2-q4": [3, 5, 4, 1, 0],
      "cs2-q5": [5, 4, 3, 2],
    },
  },
  "alumni-2569": {
    counts: {
      "cs2-q1": [0, 1, 3, 5, 2],
      "cs2-q2": [1, 2, 4, 3, 0],
      "cs2-q3": [0, 1, 2, 5, 3],
      "cs2-q4": [0, 2, 4, 3, 1],
      "cs2-q5": [3, 2, 4, 2],
    },
  },
  // Only 3 respondents: fewer than the minimum, so the results page hides these.
  "graduate-users-2569": {
    counts: {
      "cs2-q1": [0, 0, 1, 2, 0],
      "cs2-q2": [0, 1, 1, 1, 0],
      "cs2-q3": [0, 0, 0, 2, 1],
      "cs2-q4": [0, 1, 1, 0, 0],
      "cs2-q5": [1, 1, 0, 1],
    },
  },
};
