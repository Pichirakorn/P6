// Open-ended comments (Figma 10), issues (11–12) and sending them to the main systems (13).

export type CommentCategory = "uncategorized" | "plo" | "clo" | "support";

export interface OpenComment {
  id: string;
  roundId: string;
  text: string;
  category: CommentCategory;
  issueId: string | null; // the issue this comment is evidence for
  issueTitle?: string | null;
}

// issue: a problem to fix, sent to P1. need: a curriculum need, sent to P2.
export type IssueKind = "issue" | "need";
export type TargetSystem = "P1" | "P2";

// draft -> approved (รับรองแล้ว) -> sent (ส่งแล้ว) -> ci (the main system gave it a CI code)
export type IssueStatus = "draft" | "approved" | "sent" | "ci";

export interface Issue {
  id: string;
  title: string;
  kind: IssueKind;
  category: string;
  status: IssueStatus;
  version: number;
  approvedBy: string | null;
  recommendation: string;
  // Round the evidence comes from, and the rating question that backs it up (if any).
  evidence: {
    roundId: string;
    questionId: string | null;
    roundName?: string;
    questions?: { id: string; text: string; average: number | null; answered: number; levels: number }[];
    comments?: string[];
  };
  ci: { code: string; status: string } | null;
}

// One row of the issue list, already formatted for display.
export interface IssueSummary {
  id: string;
  title: string;
  kind: IssueKind;
  category: string;
  status: IssueStatus;
  ciCode: string | null;
}

// received: the main system took it (and may have returned a CI code). failed: try again. pending: waiting for a reply.
export type DeliveryResult = "received" | "failed" | "pending";

export interface Delivery {
  id: string;
  title: string; // "Issue: ... (รุ่น 1)" or "ผลสรุป: <round>"
  target: TargetSystem;
  sentOn: string; // ISO date
  result: DeliveryResult;
  message: string;
}

// One row of "พร้อมส่ง": an approved issue or a closed round's summary.
export interface SendItem {
  id: string;
  title: string;
  target: TargetSystem;
  contents: string; // what is sent, e.g. "ชื่อ หมวด ข้อเสนอแนะ คะแนนสรุป"
}
