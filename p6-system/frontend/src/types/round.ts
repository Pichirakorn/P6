// Survey rounds (Figma frames 05–07). One round = one survey version sent to one respondent group.

// draft: not yet open. open: accepting answers. closed: no more answers.
export type RoundStatus = "draft" | "open" | "closed";

// anonymous: no data that identifies the respondent. identified: respondent id is kept.
export type AnswerMode = "anonymous" | "identified";

export interface Round {
  id: string;
  name: string;
  group: string;
  surveyId: string;
  surveyTitle?: string;
  surveyVersion: number;
  opensOn: string; // ISO date
  closesOn: string; // ISO date
  invited: number | null; // null = unknown, so no response rate
  respondents: number;
  status: RoundStatus;
  mode: AnswerMode;
  instructions: string;
  link: string;
  token?: string;
}

// One row of the round list, already formatted for display.
export interface RoundSummary {
  id: string;
  name: string;
  group: string;
  period: string;
  responses: string;
  status: RoundStatus;
}

// One choice in "แบบสำรวจที่ใช้": a survey version that is no longer a draft.
export interface SurveyVersionOption {
  value: string; // "<surveyId>:<version>"
  surveyId: string;
  label: string;
}
