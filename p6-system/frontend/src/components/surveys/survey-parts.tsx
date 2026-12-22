import { StatusLabel, type StatusFill } from "@/components/ui/status";
import { statusLabels } from "@/lib/survey";
import type { VersionStatus } from "@/types/survey";

// Draft = empty dot, confirmed = half, used in a round (locked) = full.
const fills: Record<VersionStatus, StatusFill> = {
  draft: "empty",
  confirmed: "half",
  locked: "full",
};

export function SurveyStatus({ status }: { status: VersionStatus }) {
  return <StatusLabel fill={fills[status]} label={statusLabels[status]} />;
}
