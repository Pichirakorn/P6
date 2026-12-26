import { Router } from "express";
import { prisma } from "../../config/database.js";
import type { Prisma } from "../../../generated/prisma/client.js";
import { developmentAdminOnly } from "../../middleware/development-admin.js";

export const analyticsRouter = Router();
const minimumRespondents = 5;

const selectedRound = {
  id: true,
  name: true,
  respondentGroup: true,
  mode: true,
  status: true,
  openAt: true,
  closeAt: true,
  invitedCount: true,
  survey: {
    select: {
      title: true,
      version: true,
      questions: {
        orderBy: { order: "asc" },
        select: {
          id: true,
          code: true,
          text: true,
          required: true,
          type: true,
          options: {
            orderBy: { id: "asc" },
            select: { id: true, label: true, score: true },
          },
        },
      },
    },
  },
  responses: {
    select: {
      answers: {
        select: {
          questionId: true,
          numeric: true,
          text: true,
          option: { select: { id: true, label: true, score: true } },
        },
      },
    },
  },
} satisfies Prisma.SurveyRoundSelect;

type RoundDetail = Prisma.SurveyRoundGetPayload<{ select: typeof selectedRound }>;

const average = (scores: number[]) =>
  scores.length
    ? Number(
        (scores.reduce((total, score) => total + score, 0) / scores.length).toFixed(2),
      )
    : null;

function collectAnswerStats(round: RoundDetail) {
  const scoreByQuestion = new Map<number, number[]>();
  const scoredAnswers: number[] = [];
  let textAnswerCount = 0;
  const questionTypes = new Map(
    round.survey.questions.map((question) => [question.id, question.type]),
  );
  const answers = round.responses.flatMap((roundResponse) => roundResponse.answers);

  for (const answer of answers) {
    if (questionTypes.get(answer.questionId) === "TEXT") {
      if (answer.text?.trim()) textAnswerCount += 1;
      continue;
    }

    const score = answer.option?.score ?? answer.numeric;
    if (score === null || score === undefined) continue;

    const questionScores = scoreByQuestion.get(answer.questionId) ?? [];
    questionScores.push(score);
    scoreByQuestion.set(answer.questionId, questionScores);
    scoredAnswers.push(score);
  }

  return { scoreByQuestion, scoredAnswers, textAnswerCount };
}

function countMissingRequiredAnswers(round: RoundDetail) {
  const requiredQuestionIds = round.survey.questions
    .filter((question) => question.required)
    .map((question) => question.id);

  return round.responses.reduce((missingCount, roundResponse) => {
    const answeredQuestionIds = new Set(
      roundResponse.answers.map((answer) => answer.questionId),
    );
    return (
      missingCount +
      requiredQuestionIds.filter((id) => !answeredQuestionIds.has(id)).length
    );
  }, 0);
}

function summarizeRound(round: RoundDetail) {
  const { scoreByQuestion, scoredAnswers, textAnswerCount } = collectAnswerStats(round);
  const canShowGroupResults = round.responses.length >= minimumRespondents;

  return {
    id: round.id,
    name: round.name,
    surveyTitle: round.survey.title,
    respondentGroup: round.respondentGroup,
    mode: round.mode,
    status: round.status,
    openAt: round.openAt,
    closeAt: round.closeAt,
    invitedCount: round.invitedCount,
    responseCount: round.responses.length,
    responseRate:
      round.invitedCount && round.invitedCount > 0
        ? Math.round((round.responses.length / round.invitedCount) * 100)
        : null,
    missingRequiredAnswers: countMissingRequiredAnswers(round),
    textAnswerCount: canShowGroupResults ? textAnswerCount : null,
    averageScore: canShowGroupResults ? average(scoredAnswers) : null,
    questions: round.survey.questions.map((question) => ({
      id: question.id,
      code: question.code,
      text: question.text,
      type: question.type,
      averageScore: canShowGroupResults
        ? average(scoreByQuestion.get(question.id) ?? [])
        : null,
    })),
  };
}

function formatRoundPeriod(round: RoundDetail): string {
  if (!round.openAt || !round.closeAt) return "ไม่ระบุช่วงเวลา";
  const dateFormat = new Intl.DateTimeFormat("th-TH", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Bangkok",
  });
  return `${dateFormat.format(round.openAt)} ถึง ${dateFormat.format(round.closeAt)}`;
}

function buildRatingResults(round: RoundDetail, responseCount: number, hidden: boolean) {
  if (hidden) return [];
  return round.survey.questions
    .filter((question) => question.type === "RATING")
    .map((question) => {
      const levels = question.options.length;
      const counts = Array.from({ length: levels }, (_, index) =>
        round.responses.reduce((total, roundResponse) => {
          const answer = roundResponse.answers.find((item) => item.questionId === question.id);
          const score = answer?.option?.score ?? answer?.numeric;
          return total + (score === index + 1 ? 1 : 0);
        }, 0),
      );
      const answered = counts.reduce((total, count) => total + count, 0);
      const averageScore =
        answered === 0
          ? null
          : Number(
              (
                counts.reduce((total, count, index) => total + count * (index + 1), 0) /
                answered
              ).toFixed(2),
            );
      return {
        id: String(question.id),
        text: question.text,
        levels,
        counts,
        skipped: responseCount - answered,
        average: averageScore,
        isLow: averageScore !== null && averageScore < (levels + 1) / 2,
      };
    });
}

function buildChoiceResults(round: RoundDetail, responseCount: number, hidden: boolean) {
  if (hidden) return [];
  return round.survey.questions
    .filter((question) => question.type === "CHOICE")
    .map((question) => {
      const options = question.options.map((option) => ({
        label: option.label,
        count: round.responses.reduce(
          (total, roundResponse) =>
            total +
            roundResponse.answers.filter(
              (answer) => answer.questionId === question.id && answer.option?.id === option.id,
            ).length,
          0,
        ),
      }));
      const answered = options.reduce((total, option) => total + option.count, 0);
      return {
        id: String(question.id),
        text: question.text,
        options,
        answered,
        skipped: responseCount - answered,
      };
    });
}

function countVisibleComments(round: RoundDetail, hidden: boolean): number {
  if (hidden) return 0;
  return round.responses.reduce(
    (total, roundResponse) =>
      total +
      roundResponse.answers.filter(
        (answer) =>
          round.survey.questions.some(
            (question) => question.id === answer.questionId && question.type === "TEXT",
          ) && Boolean(answer.text?.trim()),
      ).length,
    0,
  );
}

function buildRoundResults(round: RoundDetail, dataAsOf: string) {
  const summary = summarizeRound(round);
  const hidden = summary.responseCount < minimumRespondents;
  const firstRating = round.survey.questions.find((question) => question.type === "RATING");
  return {
    roundId: String(round.id),
    roundName: round.name,
    description: `${round.survey.title} รุ่น ${round.survey.version}, ตอบแบบ${round.mode === "ANONYMOUS" ? "นิรนาม" : "ระบุตัวตน"}`,
    respondents: summary.responseCount,
    invited: round.invitedCount,
    period: formatRoundPeriod(round),
    minimumRespondents,
    hidden,
    scale: firstRating
      ? {
          levels: firstRating.options.length,
          lowest: firstRating.options[0]?.label ?? "",
          highest: firstRating.options.at(-1)?.label ?? "",
        }
      : null,
    ratings: buildRatingResults(round, summary.responseCount, hidden),
    choices: buildChoiceResults(round, summary.responseCount, hidden),
    comments: countVisibleComments(round, hidden),
    dataAsOf,
  };
}

async function getEligibleCommentRoundIds(): Promise<number[]> {
  const rounds = await prisma.surveyRound.findMany({
    where: { status: { not: "DRAFT" } },
    select: { id: true, _count: { select: { responses: true } } },
  });
  return rounds
    .filter((round) => round._count.responses >= minimumRespondents)
    .map((round) => round.id);
}

async function getCommentCategoryRows(roundIds: number[]) {
  if (roundIds.length === 0) return [];
  return prisma.answer.groupBy({
    by: ["commentCategory"],
    where: {
      question: { type: "TEXT" },
      text: { not: "" },
      response: { roundId: { in: roundIds } },
    },
    _count: { _all: true },
  });
}

function sumCommentCategories(rows: Awaited<ReturnType<typeof getCommentCategoryRows>>) {
  const counts = new Map<string, number>([
    ["plo", 0],
    ["clo", 0],
    ["support", 0],
    ["uncategorized", 0],
  ]);
  for (const row of rows) {
    const category =
      row.commentCategory === "plo" ||
      row.commentCategory === "clo" ||
      row.commentCategory === "support"
        ? row.commentCategory
        : "uncategorized";
    counts.set(category, (counts.get(category) ?? 0) + row._count._all);
  }
  return counts;
}

async function getCommentCategorySummary() {
  const roundIds = await getEligibleCommentRoundIds();
  const rows = await getCommentCategoryRows(roundIds);
  const counts = sumCommentCategories(rows);
  return [
    { category: "plo", name: "PLO", count: counts.get("plo") ?? 0 },
    { category: "clo", name: "CLO", count: counts.get("clo") ?? 0 },
    { category: "support", name: "บริการสนับสนุน", count: counts.get("support") ?? 0 },
    { category: "uncategorized", name: "ยังไม่จัดหมวด", count: counts.get("uncategorized") ?? 0 },
  ];
}

analyticsRouter.get("/dashboard", developmentAdminOnly, async (_request, response) => {
  const [
    surveyCount,
    openRoundCount,
    responseCount,
    issueCount,
    draftIssueCount,
    latestOpenRound,
    rounds,
    issues,
    activity,
    commentCategories,
  ] = await Promise.all([
    prisma.survey.count(),
    prisma.surveyRound.count({ where: { status: "OPEN" } }),
    prisma.response.count(),
    prisma.issue.count(),
    prisma.issue.count({ where: { status: "DRAFT" } }),
    prisma.surveyRound.findFirst({
      where: { status: "OPEN" },
      orderBy: { id: "desc" },
      select: selectedRound,
    }),
    prisma.surveyRound.findMany({
      orderBy: { id: "desc" },
      take: 4,
      select: selectedRound,
    }),
    prisma.issue.findMany({
      orderBy: { id: "desc" },
      take: 4,
      select: {
        id: true,
        code: true,
        category: true,
        detail: true,
        status: true,
        round: {
          select: {
            respondentGroup: true,
            survey: { select: { title: true } },
          },
        },
      },
    }),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        action: true,
        entity: true,
        entityId: true,
        createdAt: true,
        user: { select: { name: true } },
      },
    }),
    getCommentCategorySummary(),
  ]);

  const currentRound =
    latestOpenRound ??
    (await prisma.surveyRound.findFirst({
      orderBy: { id: "desc" },
      select: selectedRound,
    }));

  const currentRoundData = currentRound ? summarizeRound(currentRound) : null;

  response.json({
    minimumRespondents,
    commentCategories,
    totals: {
      surveys: surveyCount,
      openRounds: openRoundCount,
      responses: responseCount,
      issues: issueCount,
      draftIssues: draftIssueCount,
    },
    currentRound: currentRoundData,
    recentRounds: rounds.map(summarizeRound),
    recentIssues: issues.map((issue) => ({
      id: issue.id,
      code: issue.code,
      category: issue.category,
      detail: issue.detail,
      status: issue.status,
      surveyTitle: issue.round.survey.title,
      respondentGroup: issue.round.respondentGroup,
    })),
    recentActivity: activity.map((entry) => ({
      id: entry.id,
      action: entry.action,
      entity: entry.entity,
      entityId: entry.entityId,
      createdAt: entry.createdAt,
      userName: entry.user.name,
    })),
  });
});

analyticsRouter.get("/results", developmentAdminOnly, async (_request, response) => {
  const rounds = await prisma.surveyRound.findMany({
    where: { status: { not: "DRAFT" }, responses: { some: {} } },
    orderBy: { id: "desc" },
    select: selectedRound,
  });
  const dataAsOf = new Date().toISOString();
  response.json(rounds.map((round) => buildRoundResults(round, dataAsOf)));
});
