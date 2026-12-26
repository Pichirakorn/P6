import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { IssueDetail, type IssueEvidence } from "@/components/issues/issue-detail";
import { PanelFallback } from "@/components/ui/panel";
import { issueCategories } from "@/mocks/issues";
import { getApiDataOrNull } from "@/services/api";
import type { ApiIssue } from "@/types/api";

type Params = Promise<{ id: string }>;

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
  await connection();
  const { id } = await params;
  const issue = await getApiDataOrNull<ApiIssue>(`/issues/${id}`);
  if (!issue) notFound();

  const evidence: IssueEvidence = {
    roundName: issue.evidence.roundName,
    questions: issue.evidence.questions,
    comments: issue.evidence.comments,
  };

  return <IssueDetail categories={issueCategories} evidence={evidence} issue={issue} />;
}
