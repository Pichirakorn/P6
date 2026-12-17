import { AppError } from "../shared/errors/app-error.js";
export function authorize(...allowedRoles) {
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
