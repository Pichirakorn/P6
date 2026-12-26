import { Router } from "express";
import { environment } from "../../config/environment.js";
import { prisma } from "../../config/database.js";
import type { Prisma, QuestionType, RoundStatus } from "../../../generated/prisma/client.js";
import { AppError } from "../../shared/errors/app-error.js";
import { developmentAdminOnly } from "../../middleware/development-admin.js";

export const surveyRoundRouter = Router();
surveyRoundRouter.use((request, _response, next) => {
  if (request.path.startsWith("/public/")) {
    next();
    return;
  }
  developmentAdminOnly(request, _response, next);
});

const roundInclude = {
  survey: {
    include: {
      questions: {
        orderBy: { order: "asc" },
        include: { options: { orderBy: { id: "asc" } } },
      },
    },
  },
  _count: { select: { responses: true } },
} satisfies Prisma.SurveyRoundInclude;

type RoundRecord = Prisma.SurveyRoundGetPayload<{ include: typeof roundInclude }>;
type RoundStatusLabel = "draft" | "open" | "closed";

const roundStatusLabels: Record<RoundStatus, RoundStatusLabel> = {
  DRAFT: "draft",
  OPEN: "open",
  CLOSED: "closed",
};
const responseModeLabels = {
  ANONYMOUS: "anonymous",
  IDENTIFIED: "identified",
} as const;
const questionTypeLabels: Record<QuestionType, "rating" | "choice" | "text"> = {
  RATING: "rating",
  CHOICE: "choice",
  TEXT: "text",
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseId(value: string): number {
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id < 1) {
    throw new AppError("Survey round was not found", 404, "ROUND_NOT_FOUND");
  }
  return id;
}

function toRound(round: RoundRecord) {
  const tokenPath = `/s/${round.publicToken}`;
  return {
    id: String(round.id),
    name: round.name,
    group: round.respondentGroup,
    surveyTitle: round.survey.title,
    surveyId: String(round.surveyId),
    surveyVersion: round.survey.version,
    opensOn: round.openAt?.toISOString() ?? "",
    closesOn: round.closeAt?.toISOString() ?? "",
    invited: round.invitedCount,
    respondents: round._count.responses,
    status: roundStatusLabels[round.status],
    mode: responseModeLabels[round.mode],
    instructions: round.instructions,
    link: new URL(tokenPath, environment.frontendOrigin).toString(),
    token: round.publicToken,
  };
}

function requiredText(value: unknown, label: string): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new AppError(`${label} is required`, 400, "VALIDATION_ERROR");
  }
  return value.trim();
}

function parseSurveyId(value: unknown): number {
  const id = typeof value === "string" ? Number(value) : Number.NaN;
  if (typeof value !== "string" || !/^\d+$/.test(value) || !Number.isSafeInteger(id) || id < 1) {
    throw new AppError("Survey ID is invalid", 400, "VALIDATION_ERROR");
  }
  return id;
}

function parseSurveyVersion(value: unknown): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 1) {
    throw new AppError("Survey version is invalid", 400, "VALIDATION_ERROR");
  }
  return value;
}

function parseRoundMode(value: unknown): "ANONYMOUS" | "IDENTIFIED" {
  if (value !== "anonymous" && value !== "identified") {
    throw new AppError("Response mode is invalid", 400, "VALIDATION_ERROR");
  }
  return value === "anonymous" ? "ANONYMOUS" : "IDENTIFIED";
}

function parseDateRange(openInput: unknown, closeInput: unknown) {
  if (typeof openInput !== "string" || typeof closeInput !== "string") {
    throw new AppError("Open and close dates are required", 400, "VALIDATION_ERROR");
  }
  const openDate = new Date(openInput);
  const closeDate = new Date(closeInput);
  if (
    Number.isNaN(openDate.getTime()) ||
    Number.isNaN(closeDate.getTime()) ||
    closeDate < openDate
  ) {
    throw new AppError("Open and close dates are invalid", 400, "VALIDATION_ERROR");
  }
  return { openDate, closeDate };
}

function parseInvitedCount(value: unknown): number | null {
  if (value === "" || value === null || value === undefined) return null;
  if (typeof value === "number" && Number.isSafeInteger(value) && value > 0) return value;
  throw new AppError("Invited count must be a positive integer or null", 400, "VALIDATION_ERROR");
}

function parseRoundInput(input: unknown) {
  if (!isRecord(input)) {
    throw new AppError("Request body must be an object", 400, "VALIDATION_ERROR");
  }
  if (typeof input.instructions !== "string") {
    throw new AppError("Instructions must be text", 400, "VALIDATION_ERROR");
  }
  const dates = parseDateRange(input.opensOn, input.closesOn);
  return {
    name: requiredText(input.name, "Round name"),
    group: requiredText(input.group, "Respondent group"),
    surveyId: parseSurveyId(input.surveyId),
    surveyVersion: parseSurveyVersion(input.surveyVersion),
    invited: parseInvitedCount(input.invited),
    ...dates,
    mode: parseRoundMode(input.mode),
    instructions: input.instructions.trim(),
  };
}

async function findRoundById(id: number): Promise<RoundRecord> {
  const round = await prisma.surveyRound.findUnique({ where: { id }, include: roundInclude });
  if (!round) throw new AppError("Survey round was not found", 404, "ROUND_NOT_FOUND");
  return round;
}

surveyRoundRouter.get("/", async (_request, response) => {
  const rounds = await prisma.surveyRound.findMany({
    orderBy: { id: "desc" },
    include: roundInclude,
  });
  response.json(rounds.map(toRound));
});

surveyRoundRouter.post("/", async (request, response) => {
  const input = parseRoundInput(request.body);
  const surveyGroup = await prisma.survey.findUnique({
    where: { id: input.surveyId },
    select: { title: true },
  });
  const selectedSurvey = surveyGroup
    ? await prisma.survey.findFirst({
        where: { title: surveyGroup.title, version: input.surveyVersion },
        select: { id: true, confirmed: true },
      })
    : null;
  if (!selectedSurvey) {
    throw new AppError("Selected survey version was not found", 404, "SURVEY_VERSION_NOT_FOUND");
  }
  if (!selectedSurvey.confirmed) {
    throw new AppError("Only confirmed survey versions can be used in a round", 409, "SURVEY_NOT_CONFIRMED");
  }

  const round = await prisma.surveyRound.create({
    data: {
      name: input.name,
      surveyId: selectedSurvey.id,
      respondentGroup: input.group,
      mode: input.mode,
      status: "DRAFT",
      openAt: input.openDate,
      closeAt: input.closeDate,
      invitedCount: input.invited,
      instructions: input.instructions,
    },
    include: roundInclude,
  });
  response.status(201).json(toRound(round));
});

surveyRoundRouter.get("/public/:token", async (request, response) => {
  const round = await prisma.surveyRound.findUnique({
    where: { publicToken: request.params.token },
    include: roundInclude,
  });
  if (!round) throw new AppError("Survey link was not found", 404, "ROUND_NOT_FOUND");
  response.json({
    ...toRound(round),
    token: round.publicToken,
    surveyTitle: round.survey.title,
    questions: round.survey.questions.map((question) => ({
      id: String(question.id),
      code: question.code,
      text: question.text,
      type: questionTypeLabels[question.type],
      required: question.required,
      ...(question.type === "RATING"
        ? { levels: question.options.map((option) => option.label) }
        : {}),
      ...(question.type === "CHOICE"
        ? { options: question.options.map((option) => option.label) }
        : {}),
    })),
  });
});

surveyRoundRouter.get("/:id", async (request, response) => {
  response.json(toRound(await findRoundById(parseId(request.params.id))));
});

surveyRoundRouter.patch("/:id/status", async (request, response) => {
  const id = parseId(request.params.id);
  const round = await findRoundById(id);
  const body: unknown = request.body;
  if (!isRecord(body) || (body.status !== "open" && body.status !== "closed")) {
    throw new AppError("Status must be open or closed", 400, "VALIDATION_ERROR");
  }

  let status: RoundStatus;
  if (body.status === "open") {
    if (round.status !== "DRAFT" || !round.survey.confirmed) {
      throw new AppError("Only draft rounds with a confirmed survey can be opened", 409, "ROUND_CANNOT_OPEN");
    }
    status = "OPEN";
  } else {
    if (round.status !== "OPEN") {
      throw new AppError("Only open rounds can be closed", 409, "ROUND_CANNOT_CLOSE");
    }
    status = "CLOSED";
  }

  const updated = await prisma.surveyRound.update({
    where: { id },
    data: {
      status,
      ...(status === "OPEN" ? { openAt: new Date() } : { closeAt: new Date() }),
    },
    include: roundInclude,
  });
  response.json(toRound(updated));
});

type SubmittedAnswer = { questionId: number; value: string | number };

function parseRespondentCode(value: unknown): string | null {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string") {
    throw new AppError("Respondent code must be text", 400, "VALIDATION_ERROR");
  }
  return value.trim() || null;
}

function parseAnswers(input: unknown): { token: string; respondentCode: string | null; answers: SubmittedAnswer[] } {
  if (!isRecord(input) || typeof input.token !== "string" || !input.token || !Array.isArray(input.answers)) {
    throw new AppError("Response submission is invalid", 400, "VALIDATION_ERROR");
  }
  const respondentCode = parseRespondentCode(input.respondentCode);
  const answers = input.answers.map((answer, index): SubmittedAnswer => {
    if (
      !isRecord(answer) ||
      typeof answer.questionId !== "string" ||
      !/^\d+$/.test(answer.questionId) ||
      (typeof answer.value !== "string" && typeof answer.value !== "number")
    ) {
      throw new AppError(`Answer ${index + 1} is invalid`, 400, "VALIDATION_ERROR");
    }
    return { questionId: Number(answer.questionId), value: answer.value };
  });
  return { token: input.token, respondentCode, answers };
}

surveyRoundRouter.post("/public/responses", async (request, response) => {
  const submission = parseAnswers(request.body);
  const round = await prisma.surveyRound.findUnique({
    where: { publicToken: submission.token },
    include: {
      survey: {
        include: {
          questions: { include: { options: true } },
        },
      },
    },
  });
  if (!round) throw new AppError("Survey link was not found", 404, "ROUND_NOT_FOUND");
  if (round.status !== "OPEN") {
    throw new AppError("This survey round is not accepting responses", 409, "ROUND_CLOSED");
  }
  if (round.mode === "IDENTIFIED" && !submission.respondentCode) {
    throw new AppError("Respondent code is required for this round", 400, "RESPONDENT_CODE_REQUIRED");
  }

  const questions = new Map(round.survey.questions.map((question) => [question.id, question]));
  const provided = new Map<number, SubmittedAnswer>();
  for (const answer of submission.answers) {
    if (provided.has(answer.questionId)) {
      throw new AppError("A question may only be answered once", 400, "DUPLICATE_ANSWER");
    }
    if (!questions.has(answer.questionId)) {
      throw new AppError("Answer references a question outside this survey", 400, "INVALID_QUESTION");
    }
    provided.set(answer.questionId, answer);
  }

  const missing = round.survey.questions
    .filter((question) => question.required && !provided.has(question.id))
    .map((question) => question.order);
  if (missing.length > 0) {
    throw new AppError("Required questions are unanswered", 400, "REQUIRED_ANSWERS_MISSING", { questionNumbers: missing });
  }

  const answerData = [...provided.values()].map((answer) => {
    const question = questions.get(answer.questionId);
    if (!question) throw new AppError("Question was not found", 400, "INVALID_QUESTION");
    if (question.type === "TEXT") {
      if (typeof answer.value !== "string") {
        throw new AppError(`Answer for question ${question.order} must be text`, 400, "INVALID_ANSWER");
      }
      return { questionId: question.id, text: answer.value.trim() };
    }
    if (question.type === "RATING") {
      const score = typeof answer.value === "number" ? answer.value : Number(answer.value);
      if (!Number.isInteger(score) || !question.options.some((option) => option.score === score)) {
        throw new AppError(`Answer for question ${question.order} is outside its rating scale`, 400, "INVALID_ANSWER");
      }
      return { questionId: question.id, numeric: score };
    }
    if (typeof answer.value !== "string") {
      throw new AppError(`Answer for question ${question.order} must be an option`, 400, "INVALID_ANSWER");
    }
    const option = question.options.find((item) => item.label === answer.value);
    if (!option) {
      throw new AppError(`Answer for question ${question.order} is not a valid option`, 400, "INVALID_ANSWER");
    }
    return { questionId: question.id, optionId: option.id };
  });

  const saved = await prisma.response.create({
    data: {
      roundId: round.id,
      respondentCode: round.mode === "IDENTIFIED" ? submission.respondentCode : null,
      answers: { create: answerData },
    },
    select: { id: true },
  });
  response.status(201).json({ id: saved.id, submitted: true });
});
