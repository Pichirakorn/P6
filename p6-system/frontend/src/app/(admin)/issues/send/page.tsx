import { SendBoard } from "@/components/issues/send-board";
import { issueSendTitle, issueTargets } from "@/lib/issue";
import { deliveriesMock, issuesMock } from "@/mocks/issues";
import { overviewMock } from "@/mocks/overview";
import { roundsMock } from "@/mocks/rounds";
import type { SendItem } from "@/types/issue";

// Send to P1/P2 (Figma frame 13). Ready to send: approved issues, then summaries of closed rounds
// that have enough respondents and have not been sent yet (a failed send is retried from the history).
export default function SendIssuesPage() {
  const sentTitles = new Set(deliveriesMock.map((delivery) => delivery.title));

  const issues: SendItem[] = issuesMock
    .filter((issue) => issue.status === "approved")
    .map((issue) => ({
      id: issue.id,
      title: issueSendTitle(issue),
      target: issueTargets[issue.kind],
      contents: "ชื่อ หมวด ข้อเสนอแนะ คะแนนสรุป",
    }));

  const summaries: SendItem[] = roundsMock
    .filter((round) => round.status === "closed" && round.respondents >= overviewMock.minimumGroupSize)
    .map((round) => ({
      id: `summary-${round.id}`,
      title: `ผลสรุป: ${round.name}`,
      target: "P1" as const,
      contents: "n จำนวนไม่ตอบ ค่าเฉลี่ยรายข้อ วิธีคำนวณ",
    }))
    .filter((item) => !sentTitles.has(item.title));

  return (
    <main className="page">
      <SendBoard
        history={deliveriesMock}
        // Approved issues start ticked, as on Figma 13.
        initialSelected={issues.map((item) => item.id)}
        items={[...issues, ...summaries]}
      />
    </main>
  );
}
