import type { RequestHandler } from "express";
import { AppError } from "../shared/errors/app-error.js";
import type { UserRole } from "../shared/types/auth.js";

export function authorize(...allowedRoles: UserRole[]): RequestHandler {
  return (request, _response, next) => {
    if (!request.user) {
      next(new AppError("Authentication required", 401, "UNAUTHENTICATED"));
      return;
    }
    if (!allowedRoles.includes(request.user.role)) {
      next(new AppError("You do not have permission", 403, "FORBIDDEN"));
      return;
    }
    next();
  };
}
