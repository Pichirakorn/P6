import { Suspense } from "react";
import { connection } from "next/server";
import {
  CommentsCard,
  DeliveriesCard,
  IssuesCard,
  PendingCard,
} from "@/components/dashboard/overview-cards";
import {
  ChosenOpenRoundCard,
  ChosenRateCard,
  ChosenTargetCard,
  RoundChoiceProvider,
} from "@/components/dashboard/round-cards";
import { RoundComparison } from "@/components/dashboard/round-comparison";
import { PanelFallback } from "@/components/ui/panel";
import { issueProgress, issueStatusLabels, issueTargets } from "@/lib/issue";
import { formatThaiDate } from "@/lib/format";
import { getApiData } from "@/services/api";
import type {
  ApiIssue,
  ApiRound,
  ApiSurvey,
  DashboardData,
  DashboardQuestion,
} from "@/types/api";
import type {
  Activity,
  CommentCategory,
  Delivery,
  PendingTask,
  TrackedIssue,
} from "@/types/overview";

const categoryTones: Record<CommentCategory["name"], CommentCategory["tone"]> = {
  PLO: 5,
  CLO: 4,
  "บริการสนับสนุน": 3,
  "ยังไม่จัดหมวด": 2,
};

// Pilot target from the SRS (CON-08): at least 10 responses per round.
const pilotMinimumResponses = 10;

export default function DashboardPage() {
  return (
    <main className="page">
      <Suspense fallback={<PanelFallback />}>
        <DashboardContent />
      </Suspense>
    </main>
  );
}

async function DashboardContent() {
  await connection();
  const [data, rounds, issues, surveys] = await Promise.all([
    getApiData<DashboardData>("/analytics/dashboard"),
    getApiData<ApiRound[]>("/survey-rounds"),
    getApiData<ApiIssue[]>("/issues"),
    getApiData<ApiSurvey[]>("/surveys"),
  ]);
  // Until /analytics/dashboard sends surveyVersion, take it from the round list, so rounds of
  // different survey versions are never averaged together (FR-03.05).
  const versionByRoundId = new Map(rounds.map((round) => [round.id, round.surveyVersion]));
  const chartRounds = [
    ...new Map(
      [...(data.currentRound ? [data.currentRound] : []), ...data.recentRounds].map((round) => [
        round.id,
        round,
      ]),
    ).values(),
  ].map((round) => ({
    ...round,
    surveyVersion: round.surveyVersion ?? versionByRoundId.get(String(round.id)),
  }));
  const currentRound = data.currentRound ?? data.recentRounds[0] ?? null;
  const currentApiRound = currentRound
    ? rounds.find((round) => round.id === String(currentRound.id))
    : undefined;
  const commentCategories = data.commentCategories.map((category) => ({
    name: category.name,
    count: category.count,
    tone: categoryTones[category.name],
  }));
  const pendingTasks: PendingTask[] = [
    {
      id: "uncategorizedComments",
      label: "ความเห็นยังไม่จัดหมวด",
      count: data.commentCategories.find((category) => category.category === "uncategorized")?.count ?? 0,
      tone: 2,
      href: "/responses/comments",
    },
    {
      id: "awaitingApproval",
      label: "ประเด็นรอรับรอง",
      count: issues.filter((issue) => issue.status === "draft").length,
      tone: 3,
      href: "/issues",
    },
    {
      id: "readyToSend",
      label: "ประเด็นพร้อมส่ง P1/P2",
      count: issues.filter((issue) => issue.status === "approved").length,
      tone: 5,
      href: "/issues/send",
    },
    {
      id: "failedSends",
      label: "รายการที่ส่งไม่สำเร็จ",
      count: null,
      tone: 1,
      href: "/issues/send",
    },
    {
      id: "draftSurveys",
      label: "แบบสำรวจที่ยังเป็นร่าง",
      count: surveys.filter((survey) => survey.versions[0]?.status === "draft").length,
      tone: 4,
      href: "/surveys",
    },
  ];
  const trackedIssues: TrackedIssue[] = issues.map((issue) => ({
    system: issueTargets[issue.kind],
    title: issue.title,
    status: issueStatusLabels[issue.status],
    ciCode: issue.ci?.code ?? undefined,
    progress: issueProgress[issue.status],
  }));
  const activities: Activity[] = data.recentActivity.map((item) => ({
    action: item.action,
    actor: item.userName,
    on: item.createdAt,
  }));
  const deliveries: Delivery[] = [];
  const scoredQuestions =
    currentRound?.questions.filter(
      (question) => question.type === "RATING" && question.averageScore !== null,
    ) ?? [];
  // Questions on different scales are not ranked against each other (FR-03.05).
  const oneScale = new Set(scoredQuestions.map((question) => question.levels ?? 5)).size <= 1;
  const lowest = oneScale
    ? scoredQuestions.reduce<DashboardQuestion | undefined>(
        (result, question) =>
          !result || (question.averageScore ?? Infinity) < (result.averageScore ?? Infinity)
            ? question
            : result,
        undefined,
      )
    : undefined;
  const closeAt = currentApiRound?.closesOn || currentRound?.closeAt;

  return (
    <>
      <header className="page-header">
        <h1>
          {lowest
            ? `“${lowest.text}” ได้คะแนนต่ำสุด เฉลี่ย ${lowest.averageScore?.toFixed(2)} จาก ${lowest.levels ?? 5}`
            : "ภาพรวม"}
        </h1>
        <p>
          {currentRound
            ? `${currentRound.surveyTitle} · ${currentRound.respondentGroup} ${
                currentRound.status === "OPEN"
                  ? closeAt
                    ? `ยังเปิดรับคำตอบถึง ${formatThaiDate(closeAt)}`
                    : "ยังเปิดรับคำตอบ"
                  : currentRound.status === "DRAFT"
                    ? "ยังไม่เปิดรับคำตอบ"
                    : "ปิดรับคำตอบแล้ว"
              }`
            : "สร้างแบบสำรวจและรอบแรกเพื่อเริ่มรับข้อมูล"}
        </p>
      </header>

      {/* The round cards follow one chosen round: an open round, or the latest round when none is open. */}
      <RoundChoiceProvider rounds={rounds}>
        <div className="bento">
          <RoundComparison minimumRespondents={data.minimumRespondents} rounds={chartRounds} />
          <ChosenOpenRoundCard />
          <div className="bento-mid">
            <ChosenTargetCard minimumGroupSize={data.minimumRespondents} />
            <PendingCard tasks={pendingTasks} />
          </div>
          <DeliveriesCard activities={activities} deliveries={deliveries} />
          <CommentsCard
            categories={commentCategories}
            subtitle={`รอบที่มีผู้ตอบอย่างน้อย ${data.minimumRespondents} คน`}
          />
          <ChosenRateCard pilotMinimum={pilotMinimumResponses} />
          <IssuesCard issues={trackedIssues} />
        </div>
      </RoundChoiceProvider>
    </>
  );
}
