import { type Express } from "express";
import { createServer, type Server } from "node:http";

interface StartServerOptions {
  app: Express;
  port: number;
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  shutdownTimeoutMs?: number;
}

export interface RunningServer {
  server: Server;
  shutdown(signal: string): Promise<void>;
}

export async function startServer({
  app,
  port,
  connect,
  disconnect,
  shutdownTimeoutMs = 10_000,
}: StartServerOptions): Promise<RunningServer> {
  try {
    await connect();
  } catch (error) {
    await disconnect();
    throw error;
  }

  const server = createServer(app);
  try {
    await new Promise<void>((resolve, reject) => {
      server.once("error", reject);
      server.listen(port, () => {
        server.off("error", reject);
        resolve();
      });
    });
  } catch (error) {
    await disconnect();
    if (
      error instanceof Error &&
      "code" in error &&
      error.code === "EADDRINUSE"
    )
      throw new Error(`Port ${port} is already in use`);
    throw new Error(`Unable to start HTTP server on port ${port}`);
  }

  let shutdownPromise: Promise<void> | undefined;
  return {
    server,
    shutdown(signal) {
      if (shutdownPromise) return shutdownPromise;
      console.info(`${signal} received; shutting down`);
      shutdownPromise = new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => {
          server.closeAllConnections();
          reject(new Error("HTTP server shutdown timed out"));
        }, shutdownTimeoutMs);
        timeout.unref();
        server.close((error) => {
          clearTimeout(timeout);
          if (error) reject(error);
          else resolve();
        });
      }).finally(disconnect);
      return shutdownPromise;
    },
  };
}
