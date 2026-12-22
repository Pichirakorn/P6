import { Suspense } from "react";
import { ReportView } from "@/components/reports/report-view";
import { PanelFallback } from "@/components/ui/panel";
import { allRoundReports } from "@/lib/report";

type SearchParams = Promise<{ round?: string | string[] }>;

// Reports (Figma 14). "?round=<id>" picks the round. Without it the first closed round whose
// scores can be shown opens, as in Figma; a report is mostly read after a round ends.
export default function ReportsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="page">
      <Suspense fallback={<PanelFallback />}>
        <ReportForRound searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function ReportForRound({ searchParams }: { searchParams: SearchParams }) {
  const { round } = await searchParams;
  const reports = allRoundReports();
  const initial =
    reports.find((item) => item.roundId === round) ?? reports.find((item) => item.closed && !item.hidden) ?? reports[0];

  return <ReportView initialRoundId={initial.roundId} key={initial.roundId} reports={reports} />;
}
