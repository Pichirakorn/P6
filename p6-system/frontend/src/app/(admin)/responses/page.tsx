import { Suspense } from "react";
import { connection } from "next/server";
import { ResultsView } from "@/components/results/results-view";
import { PanelFallback } from "@/components/ui/panel";
import { getApiData } from "@/services/api";
import type { ApiRoundResults } from "@/types/results";

type SearchParams = Promise<{ round?: string | string[] }>;

// Results (Figma frame 09). "?round=<id>" (from "ดูผล" on the dashboard and round pages) picks the round;
// without it, or for a round with no answers, the first round is shown. It is URL data, so it is read inside Suspense.
export default function ResponsesPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="page">
      <Suspense fallback={<PanelFallback />}>
        <ResultsForRound searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function ResultsForRound({ searchParams }: { searchParams: SearchParams }) {
  const { round } = await searchParams;
  await connection();
  const results = await getApiData<ApiRoundResults[]>("/analytics/results");
  if (results.length === 0) {
    return (
      <section className="card panel">
        <h1>ผลสำรวจ</h1>
        <p>ยังไม่มีรอบสำรวจที่มีคำตอบ</p>
      </section>
    );
  }
  const initial = results.find((item) => item.roundId === round) ?? results[0];

  // Keyed by round so a link to another round (same page, new URL) starts from that round.
  return <ResultsView initialRoundId={initial.roundId} key={initial.roundId} results={results} />;
}
