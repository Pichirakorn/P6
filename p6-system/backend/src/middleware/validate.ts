import type { RequestHandler } from "express";
import { AppError } from "../shared/errors/app-error.js";

interface ValidationIssue {
  message: string;
  path?: PropertyKey[];
}

export interface RequestSchema<T> {
  safeParse(
    input: unknown,
  ):
    | { success: true; data: T }
    | { success: false; error: { issues: ValidationIssue[] } };
}

export function validateBody<T>(schema: RequestSchema<T>): RequestHandler {
  return (request, _response, next) => {
    const result = schema.safeParse(request.body);
    if (!result.success) {
      next(
        new AppError(
          "Request validation failed",
          400,
          "VALIDATION_ERROR",
          result.error.issues.map((issue) => ({
            path: issue.path?.map(String).join(".") ?? "",
            message: issue.message,
          })),
        ),
      );
      return;
    }
    request.body = result.data;
    next();
  };
}
