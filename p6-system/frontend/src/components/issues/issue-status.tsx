import { StatusLabel } from "@/components/ui/status";
import { issueStatusFills, issueStatusLabels } from "@/lib/issue";
import type { IssueStatus } from "@/types/issue";

// label lets the detail page add the version: "มีรหัส CI รุ่น 1, รับรองโดย..."
export function IssueStatusLabel({ status, label }: { status: IssueStatus; label?: string }) {
  return <StatusLabel fill={issueStatusFills[status]} label={label ?? issueStatusLabels[status]} />;
}
