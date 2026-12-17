import type { RequestHandler } from "express";
import { AppError } from "../shared/errors/app-error.js";

export const notFoundHandler: RequestHandler = (request, _response, next) => {
  next(
    new AppError(
      `Route not found: ${request.method} ${request.path}`,
      404,
      "NOT_FOUND",
    ),
  );
};
