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
  surveyTitle: string;
  respondentGroup: string;
  status: "DRAFT" | "OPEN" | "CLOSED";
  invitedCount: number | null;
  responseCount: number;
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
  totals: {
    surveys: number;
    openRounds: number;
    responses: number;
    issues: number;
    draftIssues: number;
  };
  currentRound: {
    id: number;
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
    textAnswerCount: number;
    averageScore: number | null;
    questions: DashboardQuestion[];
  } | null;
  recentRounds: DashboardRound[];
  recentIssues: DashboardIssue[];
  recentActivity: DashboardActivity[];
}
