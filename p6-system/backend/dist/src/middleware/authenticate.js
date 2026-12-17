import { AppError } from "../shared/errors/app-error.js";
export function createAuthenticate(resolvePrincipal) {
    return async (request, _response, next) => {
        try {
            const principal = await resolvePrincipal(request);
            if (!principal) {
                throw new AppError("Authentication required", 401, "UNAUTHENTICATED");
            }
            request.user = principal;
            next();
        }
        catch (error) {
            next(error);
        }
    };
}
