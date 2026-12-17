import "dotenv/config";
function required(name) {
    const value = process.env[name]?.trim();
    if (!value) {
        throw new Error(`Missing required environment variable: ${name}`);
    }
    return value;
}
function getPort() {
    const value = Number(process.env.PORT ?? "4000");
    if (!Number.isInteger(value) || value < 1 || value > 65535) {
        throw new Error("PORT must be an integer between 1 and 65535");
    }
    return value;
}
function getFrontendOrigin() {
    const value = process.env.FRONTEND_ORIGIN?.trim() ?? "http://localhost:3000";
    try {
        return new URL(value).origin;
    }
    catch {
        throw new Error("FRONTEND_ORIGIN must be a valid URL");
    }
}
export const environment = Object.freeze({
    databaseUrl: required("DATABASE_URL"),
    port: getPort(),
    frontendOrigin: getFrontendOrigin(),
    nodeEnv: process.env.NODE_ENV ?? "development",
});
