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

  let currentRoundData = null;
  if (currentRound) {
    const scoreByQuestion = new Map<number, number[]>();
    const scoredAnswers: number[] = [];
    let textAnswerCount = 0;
    const questionTypes = new Map(
      currentRound.survey.questions.map((question) => [question.id, question.type]),
    );
    const requiredQuestionIds = currentRound.survey.questions
      .filter((question) => question.required)
      .map((question) => question.id);

    for (const roundResponse of currentRound.responses) {
      for (const answer of roundResponse.answers) {
        if (questionTypes.get(answer.questionId) === "TEXT") {
          if (answer.text?.trim()) textAnswerCount += 1;
          continue;
        }

        const score = answer.option?.score ?? answer.numeric;
        if (score !== null && score !== undefined) {
          const questionScores = scoreByQuestion.get(answer.questionId) ?? [];
          questionScores.push(score);
          scoreByQuestion.set(answer.questionId, questionScores);
          scoredAnswers.push(score);
        }
      }
    }

    const missingRequiredAnswers = currentRound.responses.reduce(
      (missingCount, roundResponse) => {
        const answeredQuestionIds = new Set(
          roundResponse.answers.map((answer) => answer.questionId),
        );
        return (
          missingCount +
          requiredQuestionIds.filter((id) => !answeredQuestionIds.has(id)).length
        );
      },
      0,
    );

    const average = (scores: number[]) =>
      scores.length
        ? Number(
            (scores.reduce((total, score) => total + score, 0) / scores.length).toFixed(2),
          )
        : null;

    currentRoundData = {
      id: currentRound.id,
      surveyTitle: currentRound.survey.title,
      respondentGroup: currentRound.respondentGroup,
      mode: currentRound.mode,
      status: currentRound.status,
      openAt: currentRound.openAt,
      closeAt: currentRound.closeAt,
      invitedCount: currentRound.invitedCount,
      responseCount: currentRound.responses.length,
      responseRate:
        currentRound.invitedCount && currentRound.invitedCount > 0
          ? Math.round(
              (currentRound.responses.length / currentRound.invitedCount) * 100,
            )
          : null,
      missingRequiredAnswers,
      textAnswerCount,
      averageScore: average(scoredAnswers),
      questions: currentRound.survey.questions.map((question) => ({
        id: question.id,
        code: question.code,
        text: question.text,
        type: question.type,
        averageScore: average(scoreByQuestion.get(question.id) ?? []),
      })),
    };
  }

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
