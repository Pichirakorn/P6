import { Suspense } from "react";
import { CommentBoard } from "@/components/results/comment-board";
import { PanelFallback } from "@/components/ui/panel";
import { allRoundResults } from "@/lib/results";
import { commentsMock, issuesMock } from "@/mocks/issues";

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
  const { round } = await searchParams;
  const results = allRoundResults();
  const current = results.find((item) => item.roundId === round) ?? results[0];
  const issueTitles = Object.fromEntries(issuesMock.map((issue) => [issue.id, issue.title]));

  return (
    <CommentBoard
      comments={commentsMock.filter((comment) => comment.roundId === current.roundId)}
      hidden={current.hidden ? { respondents: current.respondents, minimum: current.minimumRespondents } : null}
      issueTitles={issueTitles}
      key={current.roundId}
      roundId={current.roundId}
      roundName={current.roundName}
    />
  );
}
