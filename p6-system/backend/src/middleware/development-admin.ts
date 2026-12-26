import type { RequestHandler } from "express";
import { environment } from "../config/environment.js";
import { AppError } from "../shared/errors/app-error.js";

export const developmentAdminOnly: RequestHandler = (_request, _response, next) => {
  if (environment.nodeEnv === "production") {
    next(
      new AppError(
        "Administrative API is unavailable until authentication is configured",
        503,
        "AUTHENTICATION_NOT_CONFIGURED",
      ),
    );
    return;
  }
  next();
};
