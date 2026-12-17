import { Router } from "express";
import { auditLogRouter } from "./audit-log/index.js";
import { authRouter } from "./auth/index.js";
import { analyticsRouter } from "./analytics/index.js";
import { importExportRouter } from "./import-export/index.js";
import { integrationRouter } from "./integration/index.js";
import { issueRouter } from "./issue/index.js";
import { responseRouter } from "./response/index.js";
import { surveyRouter } from "./survey/index.js";
import { surveyRoundRouter } from "./survey-round/index.js";

export const apiRouter = Router();

apiRouter.use("/auth", authRouter);
apiRouter.use("/surveys", surveyRouter);
apiRouter.use("/survey-rounds", surveyRoundRouter);
apiRouter.use("/responses", responseRouter);
apiRouter.use("/analytics", analyticsRouter);
apiRouter.use("/issues", issueRouter);
apiRouter.use("/integrations", integrationRouter);
apiRouter.use("/import-export", importExportRouter);
apiRouter.use("/audit-logs", auditLogRouter);
