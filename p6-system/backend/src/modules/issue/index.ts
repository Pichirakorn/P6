import { randomUUID } from "node:crypto";
import { Router } from "express";
import type { IssueStatus, Prisma } from "../../../generated/prisma/client.js";
import { prisma } from "../../config/database.js";
import { developmentAdminOnly } from "../../middleware/development-admin.js";
import { AppError } from "../../shared/errors/app-error.js";

export const issueRouter = Router();
issueRouter.use(developmentAdminOnly);

const minimumRespondents = 5;

const issueInclude = {
  round: {
    select: {
      id: true,
      name: true,
      surveyId: true,
      survey: {
        select: {
          title: true,
          questions: {
            orderBy: { order: "asc" },
            include: { options: true },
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
    },
  },
  evidenceQuestion: { select: { id: true, text: true } },
  answers: {
    where: { question: { type: "TEXT" } },
    orderBy: { id: "asc" },
    select: { id: true, text: true, commentCategory: true },
  },
  ciRefs: { orderBy: { receivedAt: "desc" }, take: 1 },
  approvedBy: { select: { name: true } },
} satisfies Prisma.IssueInclude;

type IssueRecord = Prisma.IssueGetPayload<{ include: typeof issueInclude }>;
type IssueKindLabel = "issue" | "need";
type CommentCategoryLabel = "uncategorized" | "plo" | "clo" | "support";
type IssueStatusLabel = "draft" | "approved" | "sent" | "ci";

const issueStatuses: Record<IssueStatus, IssueStatusLabel> = {
  DRAFT: "draft",
  APPROVED: "approved",
  SENT: "sent",
  CI_LINKED: "ci",
};
const commentCategories: CommentCategoryLabel[] = ["uncategorized", "plo", "clo", "support"];

function isCommentCategory(value: unknown): value is CommentCategoryLabel {
  return commentCategories.some((category) => category === value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseId(value: string, label: string): number {
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id < 1) {
    throw new AppError(`${label} was not found`, 404, "NOT_FOUND");
  }
  return id;
}

function parseKind(value: unknown): IssueKindLabel {
  if (value !== "issue" && value !== "need") {
    throw new AppError("Issue kind must be issue or need", 400, "VALIDATION_ERROR");
  }
  return value;
}

function requiredText(value: unknown, label: string): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new AppError(`${label} is required`, 400, "VALIDATION_ERROR");
  }
  return value.trim();
}

function parseEvidenceQuestionId(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value !== "string" || !/^\d+$/.test(value)) {
    throw new AppError("Evidence question is invalid", 400, "VALIDATION_ERROR");
  }
  return Number(value);
}

function parseIssueBody(input: unknown) {
  if (!isRecord(input)) {
    throw new AppError("Request body must be an object", 400, "VALIDATION_ERROR");
  }
  if (typeof input.recommendation !== "string") {
    throw new AppError("Issue recommendation must be text", 400, "VALIDATION_ERROR");
  }
  return {
    title: requiredText(input.title, "Issue title"),
    kind: parseKind(input.kind),
    category: requiredText(input.category, "Issue category"),
    recommendation: input.recommendation.trim(),
    evidenceQuestionId: parseEvidenceQuestionId(input.questionId),
  };
}

function average(values: number[]): number | null {
  if (values.length === 0) return null;
  return Number((values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(2));
}

function ratingQuestionEvidence(issue: IssueRecord) {
  return issue.round.survey.questions
    .filter((question) => question.type === "RATING")
    .map((question) => {
      const scores = issue.round.responses.flatMap((response) => {
        const answer = response.answers.find((item) => item.questionId === question.id);
        const score = answer?.option?.score ?? answer?.numeric;
        return score === null || score === undefined ? [] : [score];
      });
      return {
        id: String(question.id),
        text: question.text,
        average: average(scores),
        answered: scores.length,
        levels: question.options.length,
      };
    });
}

function issueComments(issue: IssueRecord, canShowEvidence: boolean): string[] {
  if (!canShowEvidence) return [];
  if (issue.answers.length) return issue.answers.flatMap((answer) => (answer.text ? [answer.text] : []));
  return issue.detail.split(/\r?\n/).filter(Boolean);
}

function issueSentAt(issue: IssueRecord): string | null {
  return issue.sentAt?.toISOString() ?? null;
}

function toIssue(issue: IssueRecord) {
  const canShowEvidence = issue.round.responses.length >= minimumRespondents;
  const ci = issue.ciRefs[0];
  return {
    id: String(issue.id),
    code: issue.code,
    title: issue.title || issue.detail,
    kind: issue.kind,
    category: issue.category,
    status: issueStatuses[issue.status],
    version: issue.version,
    approvedBy: issue.approvedByName ?? issue.approvedBy?.name ?? null,
    recommendation: issue.recommendation,
    sentAt: issueSentAt(issue),
    evidence: {
      roundId: String(issue.round.id),
      roundName: issue.round.name,
      questionId: issue.evidenceQuestionId === null ? null : String(issue.evidenceQuestionId),
      questions: canShowEvidence ? ratingQuestionEvidence(issue) : [],
      comments: issueComments(issue, canShowEvidence),
    },
    ci: ci ? { code: ci.ciId, status: ci.status ?? "สถานะยังไม่ระบุ" } : null,
  };
}

async function findIssue(id: number): Promise<IssueRecord> {
  const issue = await prisma.issue.findUnique({ where: { id }, include: issueInclude });
  if (!issue) throw new AppError("Issue was not found", 404, "ISSUE_NOT_FOUND");
  return issue;
}

async function ensureRoundHasEnoughResponses(roundId: number): Promise<void> {
  const count = await prisma.response.count({ where: { roundId } });
  if (count < minimumRespondents) {
    throw new AppError(
      "Open-ended comments are hidden until the response minimum is reached",
      403,
      "GROUP_TOO_SMALL",
      { respondents: count, minimum: minimumRespondents },
    );
  }
}

issueRouter.get("/", async (_request, response) => {
  const issues = await prisma.issue.findMany({
    orderBy: [{ id: "desc" }],
    include: issueInclude,
  });
  response.json(issues.map(toIssue));
});

issueRouter.get("/comments", async (request, response) => {
  const rawRoundId = request.query.roundId;
  const roundId = typeof rawRoundId === "string" ? parseId(rawRoundId, "Round") : null;
  if (roundId === null) {
    throw new AppError("Round ID is required", 400, "VALIDATION_ERROR");
  }
  const round = await prisma.surveyRound.findUnique({
    where: { id: roundId },
    select: { id: true, name: true, _count: { select: { responses: true } } },
  });
  if (!round) throw new AppError("Survey round was not found", 404, "ROUND_NOT_FOUND");
  if (round._count.responses < minimumRespondents) {
    response.json({
      roundId: String(round.id),
      roundName: round.name,
      hidden: { respondents: round._count.responses, minimum: minimumRespondents },
      comments: [],
    });
    return;
  }

  const comments = await prisma.answer.findMany({
    where: {
      question: { type: "TEXT" },
      ...(roundId === null ? {} : { response: { roundId } }),
    },
    orderBy: { id: "asc" },
    select: {
      id: true,
      text: true,
      commentCategory: true,
      issueId: true,
      issue: { select: { title: true, detail: true } },
      response: {
        select: {
          round: { select: { id: true, name: true } },
        },
      },
    },
  });
  response.json({
    roundId: String(round.id),
    roundName: round.name,
    hidden: null,
    comments: comments.flatMap((comment) =>
      comment.text?.trim()
        ? [{
            id: String(comment.id),
            roundId: String(comment.response.round.id),
            roundName: comment.response.round.name,
            text: comment.text,
            category: isCommentCategory(comment.commentCategory) ? comment.commentCategory : "uncategorized",
            issueId: comment.issueId === null ? null : String(comment.issueId),
            issueTitle: comment.issue?.title || comment.issue?.detail || null,
          }]
        : [],
    ),
  });
});

issueRouter.patch("/comments/:id/category", async (request, response) => {
  const id = parseId(request.params.id, "Comment");
  const input: unknown = request.body;
  if (!isRecord(input) || !isCommentCategory(input.category)) {
    throw new AppError("Comment category is invalid", 400, "VALIDATION_ERROR");
  }
  const comment = await prisma.answer.findUnique({
    where: { id },
    select: { response: { select: { roundId: true } }, question: { select: { type: true } } },
  });
  if (!comment || comment.question.type !== "TEXT") {
    throw new AppError("Open-ended comment was not found", 404, "COMMENT_NOT_FOUND");
  }
  await ensureRoundHasEnoughResponses(comment.response.roundId);
  const updated = await prisma.answer.update({
    where: { id },
    data: { commentCategory: input.category },
    select: { id: true, commentCategory: true },
  });
  response.json({ id: String(updated.id), category: updated.commentCategory });
});

function parseCommentIds(input: unknown): number[] {
  if (!isRecord(input) || !Array.isArray(input.commentIds) || input.commentIds.length === 0) {
    throw new AppError("Select at least one comment", 400, "VALIDATION_ERROR");
  }
  const commentIds = input.commentIds.map((value) => {
    if (typeof value !== "string" || !/^\d+$/.test(value)) {
      throw new AppError("Comment IDs are invalid", 400, "VALIDATION_ERROR");
    }
    return Number(value);
  });
  if (new Set(commentIds).size !== commentIds.length) {
    throw new AppError("Duplicate comment IDs are not allowed", 400, "VALIDATION_ERROR");
  }
  return commentIds;
}

function parseIssueIds(input: unknown): number[] {
  if (!isRecord(input) || !Array.isArray(input.issueIds) || input.issueIds.length === 0) {
    throw new AppError("Select at least one issue", 400, "VALIDATION_ERROR");
  }
  const issueIds = input.issueIds.map((value) => {
    if (typeof value !== "string") {
      throw new AppError("Issue IDs are invalid", 400, "VALIDATION_ERROR");
    }
    return parseId(value, "Issue");
  });
  if (new Set(issueIds).size !== issueIds.length) {
    throw new AppError("Duplicate issue IDs are not allowed", 400, "VALIDATION_ERROR");
  }
  return issueIds;
}

async function findSelectedComments(commentIds: number[]) {
  const comments = await prisma.answer.findMany({
    where: { id: { in: commentIds }, question: { type: "TEXT" } },
    select: { id: true, text: true, questionId: true, response: { select: { roundId: true } } },
  });
  if (comments.length !== commentIds.length) {
    throw new AppError("One or more comments were not found", 404, "COMMENT_NOT_FOUND");
  }
  const roundIds = new Set(comments.map((comment) => comment.response.roundId));
  if (roundIds.size !== 1) {
    throw new AppError("Comments must be from the same survey round", 400, "CROSS_ROUND_COMMENTS");
  }
  const roundId = comments[0].response.roundId;
  await ensureRoundHasEnoughResponses(roundId);
  return { comments, roundId };
}

function issueFromComments(input: unknown, comments: Awaited<ReturnType<typeof findSelectedComments>>["comments"]) {
  if (!isRecord(input)) {
    throw new AppError("Request body must be an object", 400, "VALIDATION_ERROR");
  }
  const detail = comments.flatMap((comment) => (comment.text?.trim() ? [comment.text.trim()] : [])).join("\n");
  const questionIds = [...new Set(comments.map((comment) => comment.questionId))];
  const kind = parseKind(input.kind ?? "issue");
  const category =
    typeof input.category === "string" && input.category.trim()
      ? input.category.trim()
      : kind === "issue"
        ? "บริการสนับสนุน"
        : "PLO";
  const title =
    typeof input.title === "string" && input.title.trim()
      ? input.title.trim()
      : detail.split(/\r?\n/)[0].slice(0, 100) || "ประเด็นจากความเห็น";

  return {
    title,
    kind,
    category,
    detail,
    evidenceQuestionId: questionIds.length === 1 ? questionIds[0] : null,
  };
}

async function createIssueFromComments(input: unknown): Promise<IssueRecord> {
  const commentIds = parseCommentIds(input);
  const { comments, roundId } = await findSelectedComments(commentIds);
  const issueData = issueFromComments(input, comments);
  return prisma.$transaction((transaction) =>
    transaction.issue.create({
      data: {
        code: `P6-${randomUUID()}`,
        ...issueData,
        roundId,
        answers: { connect: commentIds.map((id) => ({ id })) },
      },
      include: issueInclude,
    }),
  );
}

issueRouter.post("/from-comments", async (request, response) => {
  const created = await createIssueFromComments(request.body);
  response.status(201).json(toIssue(created));
});

issueRouter.post("/send", async (request, response) => {
  const issueIds = parseIssueIds(request.body);
  const sentAt = new Date();
  await prisma.$transaction(async (transaction) => {
    const updated = await transaction.issue.updateMany({
      where: { id: { in: issueIds }, status: "APPROVED" },
      data: { status: "SENT", sentAt },
    });
    if (updated.count !== issueIds.length) {
      throw new AppError("Only approved issues can be sent", 409, "ISSUE_NOT_APPROVED");
    }
  });
  response.json({ issueIds: issueIds.map(String), sentAt: sentAt.toISOString() });
});

issueRouter.get("/:id", async (request, response) => {
  response.json(toIssue(await findIssue(parseId(request.params.id, "Issue"))));
});

issueRouter.post("/:id/versions", async (request, response) => {
  const current = await findIssue(parseId(request.params.id, "Issue"));
  if (current.status === "DRAFT") {
    throw new AppError("Draft issues are edited in place", 409, "ISSUE_ALREADY_DRAFT");
  }
  const next = await prisma.issue.create({
    data: {
      code: `P6-${randomUUID()}`,
      title: current.title,
      kind: current.kind,
      roundId: current.roundId,
      category: current.category,
      detail: current.detail,
      recommendation: current.recommendation,
      evidenceQuestionId: current.evidenceQuestionId,
      version: current.version + 1,
      sourceRef: current.code,
    },
    include: issueInclude,
  });
  response.status(201).json(toIssue(next));
});

issueRouter.put("/:id", async (request, response) => {
  const id = parseId(request.params.id, "Issue");
  const input = parseIssueBody(request.body);
  const current = await findIssue(id);
  const question = input.evidenceQuestionId === null
    ? null
    : await prisma.question.findFirst({
        where: { id: input.evidenceQuestionId, surveyId: current.round.surveyId },
        select: { id: true },
      });
  if (input.evidenceQuestionId !== null && !question) {
    throw new AppError("Evidence question must belong to this round's survey", 400, "INVALID_EVIDENCE");
  }
  const detail = current.detail;
  const saved = current.status === "DRAFT"
    ? await prisma.issue.update({
        where: { id },
        data: {
          title: input.title,
          kind: input.kind,
          category: input.category,
          recommendation: input.recommendation,
          evidenceQuestionId: input.evidenceQuestionId,
        },
        include: issueInclude,
      })
    : await prisma.issue.create({
        data: {
          code: `P6-${randomUUID()}`,
          title: input.title,
          kind: input.kind,
          roundId: current.roundId,
          category: input.category,
          detail,
          recommendation: input.recommendation,
          evidenceQuestionId: input.evidenceQuestionId,
          version: current.version + 1,
          sourceRef: current.code,
        },
        include: issueInclude,
      });
  response.json(toIssue(saved));
});

issueRouter.post("/:id/approve", async (request, response) => {
  const id = parseId(request.params.id, "Issue");
  const issue = await findIssue(id);
  await ensureRoundHasEnoughResponses(issue.roundId);
  const input: unknown = request.body;
  if (!isRecord(input) || typeof input.approverName !== "string" || !input.approverName.trim()) {
    throw new AppError("Approver name is required", 400, "VALIDATION_ERROR");
  }
  if (issue.status !== "DRAFT") {
    throw new AppError("Only draft issues can be approved", 409, "ISSUE_NOT_DRAFT");
  }
  if (!issue.recommendation.trim() || (!issue.evidenceQuestionId && issue.answers.length === 0)) {
    throw new AppError("Issue needs a recommendation and supporting evidence before approval", 409, "ISSUE_EVIDENCE_REQUIRED");
  }
  const approved = await prisma.issue.update({
    where: { id },
    data: {
      status: "APPROVED",
      approvedByName: input.approverName.trim(),
      approvedAt: new Date(),
    },
    include: issueInclude,
  });
  response.json(toIssue(approved));
});
