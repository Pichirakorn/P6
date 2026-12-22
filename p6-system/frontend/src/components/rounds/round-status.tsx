import { StatusLabel } from "@/components/ui/status";
import { roundStatusFills, roundStatusLabels } from "@/lib/round";
import type { RoundStatus as Status } from "@/types/round";

export function RoundStatus({ status }: { status: Status }) {
  return <StatusLabel fill={roundStatusFills[status]} label={roundStatusLabels[status]} />;
}
