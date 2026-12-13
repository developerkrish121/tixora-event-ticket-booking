import { createServer } from "node:http";
import express from "express";
import { afterEach, describe, expect, it, vi } from "vitest";
import { startServer } from "../src/lifecycle.js";

const running: Array<{ shutdown(signal: string): Promise<void> }> = [];

afterEach(async () => {
  await Promise.all(running.splice(0).map((server) => server.shutdown("test")));
});

describe("server lifecycle", () => {
  it("starts normally and disconnects once during repeated shutdown", async () => {
    const app = express().get("/health", (_request, response) =>
      response.json({ success: true }),
    );
    const connect = vi.fn(async () => undefined);
    const disconnect = vi.fn(async () => undefined);
    const instance = await startServer({ app, port: 0, connect, disconnect });
    running.push(instance);

    const address = instance.server.address();
    if (!address || typeof address === "string") throw new Error("No port");
    expect(
      (await fetch(`http://127.0.0.1:${address.port}/health`)).status,
    ).toBe(200);

    await Promise.all([
      instance.shutdown("SIGINT"),
      instance.shutdown("SIGTERM"),
    ]);
    expect(connect).toHaveBeenCalledOnce();
    expect(disconnect).toHaveBeenCalledOnce();
  });

  it("reports a port collision clearly and disconnects", async () => {
    const occupied = createServer();
    await new Promise<void>((resolve) => occupied.listen(0, resolve));
    const address = occupied.address();
    if (!address || typeof address === "string") throw new Error("No port");
    const disconnect = vi.fn(async () => undefined);

    await expect(
      startServer({
        app: express(),
        port: address.port,
        connect: async () => undefined,
        disconnect,
      }),
    ).rejects.toThrow(`Port ${address.port} is already in use`);
    expect(disconnect).toHaveBeenCalledOnce();
    await new Promise<void>((resolve) => occupied.close(() => resolve()));
  });

  it("cleans up after a database connection failure", async () => {
    const disconnect = vi.fn(async () => undefined);
    await expect(
      startServer({
        app: express(),
        port: 0,
        connect: async () => {
          throw new Error("database unavailable");
        },
        disconnect,
      }),
    ).rejects.toThrow("database unavailable");
    expect(disconnect).toHaveBeenCalledOnce();
  });
});
