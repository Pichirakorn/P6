import { AppError } from "../shared/errors/app-error.js";
export function validateBody(schema) {
    return (request, _response, next) => {
        const result = schema.safeParse(request.body);
        if (!result.success) {
            next(new AppError("Request validation failed", 400, "VALIDATION_ERROR", result.error.issues.map((issue) => ({
                path: issue.path?.map(String).join(".") ?? "",
                message: issue.message,
            }))));
            return;
        }
        request.body = result.data;
        next();
    };
}
