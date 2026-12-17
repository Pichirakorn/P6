export const userRoles = [
  "SURVEY_ADMIN",
  "ANALYST",
  "QA",
  "EXECUTIVE",
] as const;

export type UserRole = (typeof userRoles)[number];

export interface AuthPrincipal {
  userId: number;
  role: UserRole;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthPrincipal;
    }
  }
}
