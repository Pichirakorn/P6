import { notFound } from "next/navigation";
import { Suspense } from "react";
import { IssueDetail, type IssueEvidence } from "@/components/issues/issue-detail";
import { PanelFallback } from "@/components/ui/panel";
import { allRoundResults } from "@/lib/results";
import { answeredCount } from "@/lib/score";
import { commentsMock, findIssue, issueCategories, issuesMock } from "@/mocks/issues";
import { findRound } from "@/mocks/rounds";

type Params = Promise<{ id: string }>;

export function generateStaticParams() {
  return issuesMock.map((issue) => ({ id: issue.id }));
}

// Issue detail (Figma frame 12). The id is read inside Suspense, as on the round and survey pages.
export default function IssuePage({ params }: { params: Params }) {
  return (
    <main className="page">
      <Suspense fallback={<PanelFallback backHref="/issues" backLabel="รายการประเด็น" />}>
        <IssueById params={params} />
      </Suspense>
    </main>
  );
}

async function IssueById({ params }: { params: Params }) {
  const { id } = await params;
  const issue = findIssue(id);
  if (!issue) notFound();

  const results = allRoundResults().find((item) => item.roundId === issue.evidence.roundId);
  const evidence: IssueEvidence = {
    roundName: findRound(issue.evidence.roundId)?.name ?? issue.evidence.roundId,
    questions: (results?.ratings ?? []).map((rating) => ({
      id: rating.id,
      text: rating.text,
      average: rating.average,
      answered: answeredCount(rating.counts),
      levels: rating.levels,
    })),
    comments: commentsMock.filter((comment) => comment.issueId === issue.id).map((comment) => comment.text),
  };

  return <IssueDetail categories={issueCategories} evidence={evidence} issue={issue} />;
}
