import { Suspense } from "react";
import { connection } from "next/server";
import { SendBoard } from "@/components/issues/send-board";
import { issueSendTitle, issueTargets } from "@/lib/issue";
import { PanelFallback } from "@/components/ui/panel";
import { getApiData } from "@/services/api";
import type { ApiIssue } from "@/types/api";
import type { SendItem } from "@/types/issue";

// Show approved issues ready to send and persisted issue send history.
export default function SendIssuesPage() {
  return (
    <main className="page">
      <Suspense fallback={<PanelFallback />}>
        <SendIssuesContent />
      </Suspense>
    </main>
  );
}

async function SendIssuesContent() {
  await connection();
  const apiIssues = await getApiData<ApiIssue[]>("/issues");
  const sentIssues = apiIssues
    .flatMap((issue) => {
      if (issue.status !== "sent") return [];
      if (!issue.sentAt) throw new Error(`Sent issue ${issue.id} has no sent timestamp`);
      const target = issueTargets[issue.kind];
      return [{
        id: `issue-${issue.id}`,
        title: issueSendTitle(issue),
        target,
        sentOn: issue.sentAt.slice(0, 10),
        result: "pending" as const,
        message: `รอ ${target} ตอบรับ`,
      }];
    });

  const issues: SendItem[] = apiIssues
    .filter((issue) => issue.status === "approved")
    .map((issue) => ({
      id: issue.id,
      title: issueSendTitle(issue),
      target: issueTargets[issue.kind],
      contents: "ชื่อ หมวด ข้อเสนอแนะ คะแนนสรุป",
    }));

  return (
    <SendBoard
      history={sentIssues}
      // Approved issues start ticked, as on Figma 13.
      initialSelected={issues.map((item) => item.id)}
      items={issues}
    />
  );
}
