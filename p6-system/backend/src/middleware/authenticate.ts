import type { Request, RequestHandler } from "express";
import { AppError } from "../shared/errors/app-error.js";
import type { AuthPrincipal } from "../shared/types/auth.js";

export type PrincipalResolver = (
  request: Request,
) => Promise<AuthPrincipal | null>;

export function createAuthenticate(
  resolvePrincipal: PrincipalResolver,
): RequestHandler {
  return async (request, _response, next) => {
    try {
      const principal = await resolvePrincipal(request);
      if (!principal) {
        throw new AppError("Authentication required", 401, "UNAUTHENTICATED");
      }
      request.user = principal;
      next();
    } catch (error) {
      next(error);
    }
  };
}
