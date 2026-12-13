import { createApp } from "./app.js";
import { connectDatabase, disconnectDatabase } from "./config/database.js";
import { loadEnvironment } from "./config/environment.js";
import { startServer } from "./lifecycle.js";

async function start(): Promise<void> {
  const environment = loadEnvironment();
  const running = await startServer({
    app: createApp({
      corsOrigin: environment.CORS_ORIGIN,
      trustProxyHops: environment.TRUST_PROXY_HOPS,
      authRateLimit: {
        windowMs: environment.AUTH_RATE_LIMIT_WINDOW_MS,
        max: environment.AUTH_RATE_LIMIT_MAX,
      },
      apiRateLimit: {
        windowMs: environment.AUTH_RATE_LIMIT_WINDOW_MS,
        max: environment.API_RATE_LIMIT_MAX,
      },
      jwt: {
        secret: environment.JWT_SECRET,
        expiresIn: environment.JWT_EXPIRES_IN,
      },
    }),
    port: environment.PORT,
    connect: () => connectDatabase(environment.MONGODB_URI),
    disconnect: disconnectDatabase,
  });
  console.info(`API listening on port ${environment.PORT}`);

  const shutdown = async (signal: string) => {
    try {
      await running.shutdown(signal);
      process.exitCode = 0;
    } catch (error) {
      console.error(
        "Server shutdown failed:",
        error instanceof Error ? error.message : "Unknown error",
      );
      process.exitCode = 1;
    }
  };

  process.once("SIGINT", () => void shutdown("SIGINT"));
  process.once("SIGTERM", () => void shutdown("SIGTERM"));
}

start().catch((error: unknown) => {
  console.error(
    "Server startup failed:",
    error instanceof Error ? error.message : "Unknown error",
  );
  process.exitCode = 1;
});
