// Survey data for the survey screens (Figma frames 02–04).

export type QuestionType = "rating" | "choice" | "text";

interface QuestionBase {
  id: string;
  text: string;
  required: boolean;
}

// Score question. levels holds one label per score, so levels.length is the number of levels.
export interface RatingQuestion extends QuestionBase {
  type: "rating";
  levels: string[];
}

export interface ChoiceQuestion extends QuestionBase {
  type: "choice";
  options: string[];
}

export interface TextQuestion extends QuestionBase {
  type: "text";
}

export type SurveyQuestion = RatingQuestion | ChoiceQuestion | TextQuestion;

// draft: still editable. confirmed: final, can be used for a round. locked: already used in a round.
export type VersionStatus = "draft" | "confirmed" | "locked";

export interface SurveyVersion {
  number: number;
  status: VersionStatus;
  roundsUsed: number;
  questions: SurveyQuestion[];
}

export interface Survey {
  id: string;
  title: string;
  description: string;
  // Newest version first.
  versions: SurveyVersion[];
}

// What the editor works on.
export interface SurveyDraft {
  title: string;
  description: string;
  questions: SurveyQuestion[];
}

// One row of the survey list.
export interface SurveySummary {
  id: string;
  title: string;
  version: number;
  questionCount: number;
  status: VersionStatus;
  roundsUsed: number;
  href: string;
}
