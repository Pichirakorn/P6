import type { Round } from "@/types/round";
import type { Issue, OpenComment } from "@/types/issue";
import type { Survey, SurveyQuestion } from "@/types/survey";

// Expected shape for error responses returned by the backend API.
export interface ApiErrorResponse {
  error?: {
    code?: string;
    message?: string;
    details?: unknown;
  };
}

// Common response shape for endpoints that return a page of records.
export interface PaginatedResponse<T> {
  data: T[];
  page: number;
  pageSize: number;
  total: number;
}

export interface DashboardQuestion {
  id: number;
  code: string;
  text: string;
  type: "RATING" | "CHOICE" | "TEXT";
  averageScore: number | null;
}

export interface DashboardRound {
  id: number;
  name: string;
  surveyTitle: string;
  respondentGroup: string;
  mode: "ANONYMOUS" | "IDENTIFIED";
  status: "DRAFT" | "OPEN" | "CLOSED";
  openAt: string | null;
  closeAt: string | null;
  invitedCount: number | null;
  responseCount: number;
  responseRate: number | null;
  missingRequiredAnswers: number;
  textAnswerCount: number | null;
  averageScore: number | null;
  questions: DashboardQuestion[];
}

export interface DashboardIssue {
  id: number;
  code: string;
  category: string;
  detail: string;
  status: "DRAFT" | "APPROVED" | "SENT" | "CI_LINKED";
  surveyTitle: string;
  respondentGroup: string;
}

export interface DashboardActivity {
  id: number;
  action: string;
  entity: string;
  entityId: number | null;
  createdAt: string;
  userName: string;
}

export interface DashboardData {
  minimumRespondents: number;
  commentCategories: { category: "plo" | "clo" | "support" | "uncategorized"; name: string; count: number }[];
  totals: {
    surveys: number;
    openRounds: number;
    responses: number;
    issues: number;
    draftIssues: number;
  };
  currentRound: DashboardRound | null;
  recentRounds: DashboardRound[];
  recentIssues: DashboardIssue[];
  recentActivity: DashboardActivity[];
}

export interface PreviewNavigationCounts {
  uncategorizedComments: number;
  readyToSend: number;
  pendingTasks: number;
}

export type ApiSurvey = Survey;
export type ApiRound = Round;
export interface PublicSurveyRound extends Round {
  token: string;
  surveyTitle: string;
  questions: SurveyQuestion[];
}

export interface ApiIssue extends Issue {
  code: string;
  sentAt: string | null;
  evidence: Required<Issue["evidence"]>;
}

export interface ApiComments {
  roundId: string;
  roundName: string;
  hidden: { respondents: number; minimum: number } | null;
  comments: OpenComment[];
}
