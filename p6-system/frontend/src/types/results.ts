// Survey results (Figma frame 09) and the answer counts behind them.

// Answer counts of one round, by question id.
// Rating question: people per score (index 0 = score 1). Choice question: people per option, in option order.
// Anyone in the round who is not counted for a question skipped it.
// Open-ended answers are listed one by one in mocks/issues.ts (commentsMock).
export interface RoundAnswers {
  counts: Record<string, number[]>;
}

export interface RatingResult {
  id: string;
  text: string;
  levels: number;
  counts: number[];
  skipped: number;
  average: number | null; // null when nobody answered
  isLow: boolean;
}

export interface ChoiceResult {
  id: string;
  text: string;
  options: { label: string; count: number }[];
  answered: number;
  skipped: number;
}

// Everything the results page shows for one round.
export interface RoundResults {
  roundId: string;
  roundName: string;
  // "ความพึงพอใจต่อหลักสูตร รุ่น 2, ตอบแบบนิรนาม"
  description: string;
  respondents: number;
  invited: number | null;
  period: string;
  // Below this many respondents the per-question results stay hidden, so nobody can be singled out.
  minimumRespondents: number;
  hidden: boolean;
  // Labels of the lowest and highest score, for the legend: "1 = น้อยที่สุด, 5 = มากที่สุด".
  scale: { levels: number; lowest: string; highest: string } | null;
  ratings: RatingResult[];
  choices: ChoiceResult[];
  // Number of open-ended comments in this round.
  comments: number;
}

export interface ApiRoundResults extends RoundResults {
  dataAsOf: string;
}
