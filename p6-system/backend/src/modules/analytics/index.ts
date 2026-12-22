import { Router } from "express";
import { prisma } from "../../config/database.js";
import type { Prisma } from "../../../generated/prisma/client.js";

export const analyticsRouter = Router();

const selectedRound = {
  id: true,
  respondentGroup: true,
  mode: true,
  status: true,
  openAt: true,
  closeAt: true,
  invitedCount: true,
  survey: {
    select: {
      title: true,
      questions: {
        orderBy: { order: "asc" },
        select: {
          id: true,
          code: true,
          text: true,
          required: true,
          type: true,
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
          option: { select: { score: true } },
        },
      },
    },
  },
} satisfies Prisma.SurveyRoundSelect;

const recentRound = {
  id: true,
  respondentGroup: true,
  status: true,
  invitedCount: true,
  survey: { select: { title: true } },
  _count: { select: { responses: true } },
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

  return {
    id: round.id,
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
    textAnswerCount,
    averageScore: average(scoredAnswers),
    questions: round.survey.questions.map((question) => ({
      id: question.id,
      code: question.code,
      text: question.text,
      type: question.type,
      averageScore: average(scoreByQuestion.get(question.id) ?? []),
    })),
  };
}

analyticsRouter.get("/dashboard", async (_request, response) => {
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
      select: recentRound,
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
  ]);

  const currentRound =
    latestOpenRound ??
    (await prisma.surveyRound.findFirst({
      orderBy: { id: "desc" },
      select: selectedRound,
    }));

  const currentRoundData = currentRound ? summarizeRound(currentRound) : null;

  response.json({
    totals: {
      surveys: surveyCount,
      openRounds: openRoundCount,
      responses: responseCount,
      issues: issueCount,
      draftIssues: draftIssueCount,
    },
    currentRound: currentRoundData,
    recentRounds: rounds.map((round) => ({
      id: round.id,
      surveyTitle: round.survey.title,
      respondentGroup: round.respondentGroup,
      status: round.status,
      invitedCount: round.invitedCount,
      responseCount: round._count.responses,
    })),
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
