import { Suspense } from "react";
import { connection } from "next/server";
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
import { PanelFallback } from "@/components/ui/panel";
import { issueProgress, issueStatusLabels, issueTargets } from "@/lib/issue";
import { formatThaiDate } from "@/lib/format";
import { getApiData } from "@/services/api";
import type { ApiIssue, ApiRound, ApiSurvey, DashboardData, DashboardRound } from "@/types/api";
import type {
  Activity,
  CommentCategory,
  Delivery,
  PendingTask,
  RespondentGroup,
  SurveyRound,
  TrackedIssue,
} from "@/types/overview";

const categoryTones: Record<CommentCategory["name"], CommentCategory["tone"]> = {
  PLO: 5,
  CLO: 4,
  "บริการสนับสนุน": 3,
  "ยังไม่จัดหมวด": 2,
};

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
  const chartRounds = [
    ...new Map(
      [...(data.currentRound ? [data.currentRound] : []), ...data.recentRounds].map((round) => [
        round.id,
        round,
      ]),
    ).values(),
  ];
  const defaultCompareRoundId =
    chartRounds.find((round) => round.id !== data.currentRound?.id)?.id ?? null;
  const currentRound = data.currentRound ?? data.recentRounds[0] ?? null;
  const currentApiRound = currentRound
    ? rounds.find((round) => round.id === String(currentRound.id))
    : undefined;
  const round = currentRound ? toSurveyRound(currentRound, currentApiRound) : null;
  const respondentGroups: RespondentGroup[] =
    round && currentRound
      ? [{
          name: round.group,
          initial: Array.from(round.group)[0] ?? "?",
          tone: 5,
          respondents: currentRound.responseCount,
        }]
      : [];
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
  const lowest = currentRound?.questions
    .filter((question) => question.type === "RATING" && question.averageScore !== null)
    .reduce<DashboardRound["questions"][number] | undefined>(
      (result, question) =>
        !result || (question.averageScore ?? Infinity) < (result.averageScore ?? Infinity)
          ? question
          : result,
      undefined,
    );
  const closeAt = currentApiRound?.closesOn || currentRound?.closeAt;

  return (
    <>
      <header className="page-header">
        <h1>
          {lowest
            ? `“${lowest.text}” ได้คะแนนต่ำสุด เฉลี่ย ${lowest.averageScore?.toFixed(2)} จาก 5`
            : "ภาพรวม"}
        </h1>
        <p>
          {round
            ? `${round.label} ${
                round.isOpen
                  ? closeAt
                    ? `ยังเปิดรับคำตอบถึง ${formatThaiDate(closeAt)}`
                    : "ยังเปิดรับคำตอบ"
                  : "ปิดรับคำตอบแล้ว"
              }`
            : "สร้างแบบสำรวจและรอบแรกเพื่อเริ่มรับข้อมูล"}
        </p>
      </header>

      <div className="bento">
        <RoundComparison defaultCompareRoundId={defaultCompareRoundId} rounds={chartRounds} />
        <OpenRoundCard
          groups={respondentGroups}
          respondentLink={currentApiRound?.link ?? null}
          round={round}
        />
        <div className="bento-mid">
          <TargetCard minimumGroupSize={data.minimumRespondents} round={round} />
          <PendingCard tasks={pendingTasks} />
        </div>
        <DeliveriesCard activities={activities} deliveries={deliveries} />
        <CommentsCard
          categories={commentCategories}
          subtitle={`รอบที่มีผู้ตอบอย่างน้อย ${data.minimumRespondents} คน`}
        />
        <RateCard pilotMinimum={1} round={round} />
        <IssuesCard issues={trackedIssues} />
      </div>
    </>
  );
}

function toSurveyRound(round: DashboardRound, apiRound?: ApiRound): SurveyRound {
  return {
    id: String(round.id),
    group: round.respondentGroup,
    label: `${round.surveyTitle} · ${round.respondentGroup}`,
    isOpen: round.status === "OPEN",
    invited: round.invitedCount,
    respondents: round.responseCount,
    closesOn: apiRound?.closesOn || round.closeAt || "",
    questions: round.questions.flatMap((question, index) =>
      question.type === "RATING" && question.averageScore !== null
        ? [{ no: index + 1, text: question.text, average: question.averageScore }]
        : [],
    ),
    openComments: round.textAnswerCount ?? 0,
    uncategorizedComments: 0,
  };
}
