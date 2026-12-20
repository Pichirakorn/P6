import type { StatusFill } from "@/components/ui/status";
import type { CommentCategory, Issue, IssueKind, IssueStatus, IssueSummary, TargetSystem } from "@/types/issue";

// Labels and small helpers for comments and issues. No sample data here, so the mocks can use it too.

export const commentCategoryLabels: Record<CommentCategory, string> = {
  uncategorized: "ยังไม่จัดหมวด",
  plo: "PLO",
  clo: "CLO",
  support: "บริการสนับสนุน",
};

export const commentCategories = Object.keys(commentCategoryLabels) as CommentCategory[];

export const issueStatusLabels: Record<IssueStatus, string> = {
  draft: "ร่าง",
  approved: "รับรองแล้ว",
  sent: "ส่งแล้ว",
  ci: "มีรหัส CI",
};

// Status dot: empty for a draft, filling up until the main system returns a CI code.
export const issueStatusFills: Record<IssueStatus, StatusFill | number> = {
  draft: "empty",
  approved: 35,
  sent: 65,
  ci: "full",
};

// Progress bar on the dashboard ("ประเด็นที่ติดตาม"). A draft keeps a sliver so the bar is visible.
export const issueProgress: Record<IssueStatus, number> = {
  draft: 5,
  approved: 35,
  sent: 65,
  ci: 100,
};

export const issueKindLabels: Record<IssueKind, string> = {
  issue: "Issue (ส่ง P1)",
  need: "Need (ส่ง P2)",
};

export const issueTargets: Record<IssueKind, TargetSystem> = {
  issue: "P1",
  need: "P2",
};

// Name used when sending and in the send history: "Need: ฝึกทดสอบ... (รุ่น 1)"
export function issueSendTitle(issue: Pick<Issue, "kind" | "title" | "version">): string {
  return `${issue.kind === "issue" ? "Issue" : "Need"}: ${issue.title} (รุ่น ${issue.version})`;
}

export function summarizeIssue(issue: Issue): IssueSummary {
  return {
    id: issue.id,
    title: issue.title,
    kind: issue.kind,
    category: issue.category,
    status: issue.status,
    ciCode: issue.ci?.code ?? null,
  };
}
