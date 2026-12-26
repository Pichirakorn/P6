import { Router } from "express";
import { prisma } from "../../config/database.js";
import type { Prisma, QuestionType } from "../../../generated/prisma/client.js";
import { AppError } from "../../shared/errors/app-error.js";
import { developmentAdminOnly } from "../../middleware/development-admin.js";

export const surveyRouter = Router();
surveyRouter.use(developmentAdminOnly);

const surveyInclude = {
  questions: {
    orderBy: { order: "asc" },
    include: {
      options: { orderBy: { id: "asc" } },
      _count: { select: { answers: true } },
    },
  },
  _count: { select: { rounds: true } },
} satisfies Prisma.SurveyInclude;

type SurveyRecord = Prisma.SurveyGetPayload<{ include: typeof surveyInclude }>;
type QuestionInput = {
  type: "rating" | "choice" | "text";
  text: string;
  required: boolean;
  levels?: string[];
  options?: string[];
};
type SurveyInput = { title: string; description: string; questions: QuestionInput[] };
type SurveyStatus = "locked" | "confirmed" | "draft";
type QuestionTypeLabel = QuestionInput["type"];
type ParsedQuestionBase = {
  input: Record<string, unknown>;
  type: QuestionInput["type"];
  text: string;
  required: boolean;
};

const questionTypes: Record<QuestionInput["type"], QuestionType> = {
  rating: "RATING",
  choice: "CHOICE",
  text: "TEXT",
};
const questionTypeLabels: Record<QuestionType, QuestionTypeLabel> = {
  RATING: "rating",
  CHOICE: "choice",
  TEXT: "text",
};

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isQuestionType(value: unknown): value is QuestionInput["type"] {
  return value === "rating" || value === "choice" || value === "text";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseId(value: string): number {
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id < 1) {
    throw new AppError("Survey was not found", 404, "SURVEY_NOT_FOUND");
  }
  return id;
}

function parseQuestionBase(input: unknown, index: number): ParsedQuestionBase {
  if (!isRecord(input)) {
    throw new AppError(`Question ${index + 1} must be an object`, 400, "VALIDATION_ERROR");
  }
  const { type, text, required } = input;
  if (
    !isQuestionType(type) ||
    typeof text !== "string" ||
    !text.trim() ||
    typeof required !== "boolean"
  ) {
    throw new AppError(`Question ${index + 1} is invalid`, 400, "VALIDATION_ERROR");
  }
  return { input, type, text: text.trim(), required };
}

function parseQuestionOptions(
  input: Record<string, unknown>,
  type: "rating" | "choice",
  index: number,
): string[] {
  const property = type === "rating" ? "levels" : "options";
  const values = input[property];
  const minimum = type === "rating" ? 3 : 2;
  if (!isStringArray(values) || values.length < minimum || values.some((value) => !value.trim())) {
    throw new AppError(
      `Question ${index + 1} requires at least ${minimum} non-empty ${property}`,
      400,
      "VALIDATION_ERROR",
    );
  }
  if (type === "rating" && values.length > 5) {
    throw new AppError("Rating questions may have at most 5 levels", 400, "VALIDATION_ERROR");
  }
  return values;
}

function parseQuestionInput(input: unknown, index: number): QuestionInput {
  const question = parseQuestionBase(input, index);
  if (question.type === "text") {
    return { type: question.type, text: question.text, required: question.required };
  }
  const values = parseQuestionOptions(question.input, question.type, index);
  return question.type === "rating"
    ? { type: question.type, text: question.text, required: question.required, levels: values }
    : { type: question.type, text: question.text, required: question.required, options: values };
}

function parseSurveyInput(input: unknown): SurveyInput {
  if (!isRecord(input)) {
    throw new AppError("Request body must be an object", 400, "VALIDATION_ERROR");
  }
  const { title, description = "", questions } = input;
  if (typeof title !== "string" || !title.trim()) {
    throw new AppError("Survey title is required", 400, "VALIDATION_ERROR");
  }
  if (typeof description !== "string") {
    throw new AppError("Survey description must be text", 400, "VALIDATION_ERROR");
  }
  if (!Array.isArray(questions) || questions.length === 0) {
    throw new AppError("At least one question is required", 400, "VALIDATION_ERROR");
  }
  return {
    title: title.trim(),
    description: description.trim(),
    questions: questions.map(parseQuestionInput),
  };
}

function questionData(question: QuestionInput, index: number) {
  const options =
    question.type === "rating"
      ? question.levels?.map((label, optionIndex) => ({ label, score: optionIndex + 1 })) ?? []
      : question.type === "choice"
        ? question.options?.map((label) => ({ label })) ?? []
        : [];
  return {
    code: `Q${String(index + 1).padStart(2, "0")}`,
    order: index + 1,
    text: question.text,
    type: questionTypes[question.type],
    required: question.required,
    options: { create: options },
  };
}

function toQuestion(question: SurveyRecord["questions"][number]) {
  const options = question.options.map((option) => option.label);
  return {
    id: String(question.id),
    code: question.code,
    text: question.text,
    required: question.required,
    type: questionTypeLabels[question.type],
    ...(question.type === "RATING" ? { levels: options } : {}),
    ...(question.type === "CHOICE" ? { options } : {}),
  };
}

function toSurvey(records: SurveyRecord[]) {
  const latest = records[0];
  if (!latest) return undefined;
  return {
    id: String(latest.id),
    title: latest.title,
    description: latest.description,
    versions: records.map((record) => ({
      number: record.version,
      status: surveyStatus(record),
      roundsUsed: record._count.rounds,
      questions: record.questions.map(toQuestion),
    })),
  };
}

function surveyStatus(record: SurveyRecord): SurveyStatus {
  if (record._count.rounds > 0 || record.questions.some((question) => question._count.answers > 0)) {
    return "locked";
  }
  return record.confirmed ? "confirmed" : "draft";
}

async function getSurveyById(id: number): Promise<SurveyRecord> {
  const survey = await prisma.survey.findUnique({ where: { id }, include: surveyInclude });
  if (!survey) throw new AppError("Survey was not found", 404, "SURVEY_NOT_FOUND");
  return survey;
}

surveyRouter.get("/", async (_request, response) => {
  const records = await prisma.survey.findMany({
    orderBy: [{ title: "asc" }, { version: "desc" }],
    include: surveyInclude,
  });
  const grouped = new Map<string, SurveyRecord[]>();
  for (const record of records) {
    const versions = grouped.get(record.title) ?? [];
    versions.push(record);
    grouped.set(record.title, versions);
  }
  const surveys = [...grouped.values()].flatMap((versions) => {
    const survey = toSurvey(versions);
    return survey ? [survey] : [];
  });
  response.json(surveys);
});

surveyRouter.get("/:id", async (request, response) => {
  const selected = await getSurveyById(parseId(request.params.id));
  const versions = await prisma.survey.findMany({
    where: { title: selected.title },
    orderBy: { version: "desc" },
    include: surveyInclude,
  });
  response.json(toSurvey(versions));
});

surveyRouter.post("/", async (request, response) => {
  const input = parseSurveyInput(request.body);
  const latest = await prisma.survey.findFirst({
    where: { title: input.title },
    orderBy: { version: "desc" },
    select: { version: true },
  });
  const survey = await prisma.survey.create({
    data: {
      title: input.title,
      description: input.description,
      version: (latest?.version ?? 0) + 1,
      questions: { create: input.questions.map(questionData) },
    },
    include: surveyInclude,
  });
  response.status(201).json(toSurvey([survey]));
});

surveyRouter.put("/:id", async (request, response) => {
  const id = parseId(request.params.id);
  const input = parseSurveyInput(request.body);
  const current = await getSurveyById(id);
  const hasAnswers = current.questions.some((question) => question._count.answers > 0);
  const locked = current.confirmed || current._count.rounds > 0 || hasAnswers;
  const survey = locked
    ? await prisma.$transaction(async (transaction) => {
        const latest = await transaction.survey.findFirst({
          where: { title: input.title },
          orderBy: { version: "desc" },
          select: { version: true },
        });
        return transaction.survey.create({
          data: {
            title: input.title,
            description: input.description,
            version: (latest?.version ?? 0) + 1,
            questions: { create: input.questions.map(questionData) },
          },
          include: surveyInclude,
        });
      })
    : await prisma.$transaction(async (transaction) => {
      const latest = input.title === current.title
        ? null
        : await transaction.survey.findFirst({
            where: { title: input.title },
            orderBy: { version: "desc" },
            select: { version: true },
          });
        await transaction.questionOption.deleteMany({
          where: { question: { surveyId: id } },
        });
        await transaction.question.deleteMany({ where: { surveyId: id } });
        return transaction.survey.update({
          where: { id },
          data: {
            title: input.title,
            description: input.description,
            ...(latest ? { version: latest.version + 1 } : {}),
            questions: { create: input.questions.map(questionData) },
          },
          include: surveyInclude,
        });
      });
  response.json(toSurvey([survey]));
});

surveyRouter.post("/:id/confirm", async (request, response) => {
  const id = parseId(request.params.id);
  const survey = await getSurveyById(id);
  if (survey.confirmed || survey._count.rounds > 0) {
    throw new AppError("This survey version is already confirmed or in use", 409, "SURVEY_LOCKED");
  }
  const confirmed = await prisma.survey.update({
    where: { id },
    data: { confirmed: true },
    include: surveyInclude,
  });
  response.json(toSurvey([confirmed]));
});
