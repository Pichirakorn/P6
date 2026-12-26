// Data shown on the overview (dashboard) page.
// Today it comes from src/mocks/overview.ts; a backend response can be mapped to this shape later.

// Colour step from the design's score palette: 1 = orange (worst) ... 5 = green (best).
export type Tone = 1 | 2 | 3 | 4 | 5;

export interface QuestionScore {
  no: number;
  text: string;
  average: number;
}

export interface SurveyRound {
  id: string;
  group: string;
  label: string;
  isOpen: boolean;
  invited: number | null;
  respondents: number;
  closesOn: string;
  questions: QuestionScore[];
  openComments: number;
  uncategorizedComments: number;
}

export interface RespondentGroup {
  name: string;
  initial: string;
  tone: Tone;
  respondents: number | null;
}

export interface PendingTask {
  id: "uncategorizedComments" | "awaitingApproval" | "readyToSend" | "failedSends" | "draftSurveys";
  label: string;
  count: number | null;
  tone: Tone;
  href: string;
}

export interface CommentCategory {
  name: string;
  count: number;
  tone: Tone;
}

export interface TrackedIssue {
  system: "P1" | "P2";
  title: string;
  status: string;
  ciCode?: string;
  progress: number;
}

export interface Delivery {
  system: "P1" | "P2";
  title: string;
  sentOn: string;
  succeeded: boolean;
}

export interface Activity {
  action: string;
  actor: string;
  on: string;
}

export interface OverviewData {
  rounds: SurveyRound[];
  defaultCompareRoundId: string;
  respondentGroups: RespondentGroup[];
  minimumGroupSize: number;
  pilotMinimumResponses: number;
  respondentLink: string;
  pendingTasks: PendingTask[];
  commentCategories: CommentCategory[];
  trackedIssues: TrackedIssue[];
  deliveries: Delivery[];
  activities: Activity[];
}
