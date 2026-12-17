import { app } from "./app.js";
import { connectDatabase, disconnectDatabase, } from "./config/database.js";
import { environment } from "./config/environment.js";
async function startServer() {
    await connectDatabase();
    const server = app.listen(environment.port, () => {
        console.info(`P6 API listening on http://localhost:${environment.port}`);
    });
    let shuttingDown = false;
    const shutdown = (signal) => {
        if (shuttingDown)
            return;
        shuttingDown = true;
        console.info(`${signal} received; shutting down gracefully`);
        server.close((error) => {
            void disconnectDatabase().then(() => {
                if (error) {
                    console.error("Error while closing HTTP server:", error);
                    process.exitCode = 1;
                }
            });
        });
    };
    process.once("SIGINT", () => shutdown("SIGINT"));
    process.once("SIGTERM", () => shutdown("SIGTERM"));
}
void startServer().catch(async (error) => {
    console.error("Failed to start P6 API:", error);
    try {
        await disconnectDatabase();
    }
    catch (disconnectError) {
        console.error("Failed to disconnect Prisma after startup error:", disconnectError);
    }
    process.exitCode = 1;
});
