import {
  CommentsCard,
  DeliveriesCard,
  IssuesCard,
  OpenRoundCard,
  PendingCard,
  RateCard,
  TargetCard,
} from "@/components/dashboard/overview-cards";
import { RoundComparison } from "@/components/dashboard/round-comparison";
import { formatThaiDate } from "@/lib/format";
import { overviewMock } from "@/mocks/overview";

// ภาพรวม: built from the Figma frame "01 ภาพรวม". Data comes from the mock file for now.
export default function DashboardPage() {
  const data = overviewMock;
  const openRound = data.rounds.find((round) => round.isOpen) ?? data.rounds[0];
  const lowest = [...openRound.questions].sort((a, b) => a.average - b.average)[0];

  return (
    <main className="page">
      <header className="page-header">
        <h1>
          {lowest
            ? `“${lowest.text}” ได้คะแนนต่ำสุด เฉลี่ย ${lowest.average.toFixed(2)} จาก 5`
            : "ภาพรวม"}
        </h1>
        <p>
          {openRound.label}{" "}
          {openRound.isOpen ? `ยังเปิดรับคำตอบถึง ${formatThaiDate(openRound.closesOn)}` : "ปิดรับคำตอบแล้ว"}
        </p>
      </header>

      <div className="bento">
        <RoundComparison defaultCompareRoundId={data.defaultCompareRoundId} rounds={data.rounds} />
        <OpenRoundCard groups={data.respondentGroups} respondentLink={data.respondentLink} round={openRound} />
        <div className="bento-mid">
          <TargetCard minimumGroupSize={data.minimumGroupSize} round={openRound} />
          <PendingCard tasks={data.pendingTasks} />
        </div>
        <DeliveriesCard activities={data.activities} deliveries={data.deliveries} />
        <CommentsCard categories={data.commentCategories} />
        <RateCard pilotMinimum={data.pilotMinimumResponses} round={openRound} />
        <IssuesCard issues={data.trackedIssues} />
      </div>
    </main>
  );
}
