import { Suspense } from "react";
import { connection } from "next/server";
import { ReportView } from "@/components/reports/report-view";
import { PanelFallback } from "@/components/ui/panel";
import { getApiData } from "@/services/api";
import type { ApiIssue, ApiRound } from "@/types/api";
import type { RoundReport } from "@/types/report";
import type { ApiRoundResults } from "@/types/results";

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
  await connection();
  const [results, rounds, issues] = await Promise.all([
    getApiData<ApiRoundResults[]>("/analytics/results"),
    getApiData<ApiRound[]>("/survey-rounds"),
    getApiData<ApiIssue[]>("/issues"),
  ]);
  const roundsById = new Map(rounds.map((item) => [item.id, item]));
  const surveyRoundIds = new Map<string, Set<string>>();
  for (const item of rounds) {
    const roundIds = surveyRoundIds.get(item.surveyId) ?? new Set<string>();
    roundIds.add(item.id);
    surveyRoundIds.set(item.surveyId, roundIds);
  }
  const reports: RoundReport[] = results.flatMap((result) => {
    const sourceRound = roundsById.get(result.roundId);
    if (!sourceRound) return [];
    const relatedRoundIds = surveyRoundIds.get(sourceRound.surveyId) ?? new Set<string>();
    const reportIssues = issues
      .filter((issue) => issue.status !== "draft" && relatedRoundIds.has(issue.evidence.roundId))
      .map((issue) => ({
        id: issue.id,
        title: issue.title,
        recommendation: issue.recommendation,
      }));
    return [{
      roundId: result.roundId,
      roundName: result.roundName,
      closed: sourceRound.status === "closed",
      surveyTitle: sourceRound.surveyTitle ?? result.description,
      source: `P6 แบบสำรวจรุ่น ${sourceRound.surveyVersion}`,
      period: result.period,
      respondents: result.invited
        ? `${result.respondents} คน จากผู้ได้รับเชิญ ${result.invited} คน`
        : `${result.respondents} คน (ไม่ทราบจำนวนผู้ได้รับเชิญ)`,
      respondentCount: result.respondents,
      dataAsOf: result.dataAsOf,
      hidden: result.hidden,
      minimumRespondents: result.minimumRespondents,
      ratings: result.ratings.map((rating) => ({
        id: rating.id,
        text: rating.text,
        answered: rating.counts.reduce((total, count) => total + count, 0),
        skipped: rating.skipped,
        average: rating.average,
      })),
      issues: reportIssues,
    }];
  });
  if (reports.length === 0) {
    return (
      <section className="card panel">
        <h1>รายงาน</h1>
        <p>ยังไม่มีรอบสำรวจที่มีคำตอบสำหรับสร้างรายงาน</p>
      </section>
    );
  }
  const initial =
    reports.find((item) => item.roundId === round) ?? reports.find((item) => item.closed && !item.hidden) ?? reports[0];

  return <ReportView initialRoundId={initial.roundId} key={initial.roundId} reports={reports} />;
}
