import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { CommentBoard } from "@/components/results/comment-board";
import { PanelFallback } from "@/components/ui/panel";
import { getApiData } from "@/services/api";
import type { ApiComments, ApiRound } from "@/types/api";

type SearchParams = Promise<{ round?: string | string[] }>;

// Open-ended comments (Figma frame 10). "?round=<id>" comes from "อ่านความเห็น" on the results page;
// without it the first round is shown. It is URL data, so it is read inside Suspense.
export default function CommentsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="page">
      <Suspense fallback={<PanelFallback backHref="/responses" backLabel="ผลสำรวจ" />}>
        <CommentsForRound searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function CommentsForRound({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  const { round } = await searchParams;
  const rounds = await getApiData<ApiRound[]>("/survey-rounds");
  if (rounds.length === 0) {
    return <p className="card panel table-empty">ยังไม่มีรอบสำรวจ</p>;
  }
  const requestedRound = Array.isArray(round) ? round[0] : round;
  const current = rounds.find((item) => item.id === requestedRound) ?? (requestedRound ? null : rounds[0]);
  if (!current) notFound();
  const result = await getApiData<ApiComments>(
    `/issues/comments?roundId=${encodeURIComponent(current.id)}`,
  );

  return (
    <CommentBoard
      comments={result.comments}
      hidden={result.hidden}
      key={current.id}
      roundId={current.id}
      roundName={current.name}
    />
  );
}
