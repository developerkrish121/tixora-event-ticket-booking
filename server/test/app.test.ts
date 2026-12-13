import request from "supertest";
import express from "express";
import { describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app.js";
import { errorHandler } from "../src/middleware/errors.js";

describe("HTTP application", () => {
  const app = createApp({
    corsOrigin: "http://localhost:5173",
    jwt: {
      secret: "test-secret-that-is-longer-than-32-characters",
      expiresIn: "1h",
    },
  });

  it("returns the API status from the health endpoint", async () => {
    const response = await request(app).get("/api/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      message: "Event Ticket Booking API is running",
    });
  });

  it("reports readiness separately from liveness", async () => {
    const response = await request(app).get("/api/ready");

    expect(response.status).toBe(503);
    expect(response.body).toEqual({
      success: false,
      message: "Database is not ready",
    });
  });

  it("returns 404 JSON for an unknown route", async () => {
    const response = await request(app).get("/not-found");

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      success: false,
      message: "Route not found",
    });
  });

  it("sets security headers and allows only the configured browser origin", async () => {
    const allowed = await request(app)
      .get("/api/health")
      .set("Origin", "http://localhost:5173");
    const other = await request(app)
      .get("/api/health")
      .set("Origin", "https://untrusted.example");

    expect(allowed.headers["x-content-type-options"]).toBe("nosniff");
    expect(allowed.headers["content-security-policy"]).toEqual(
      expect.any(String),
    );
    expect(allowed.headers["content-security-policy"]).toContain(
      "default-src 'self'",
    );
    expect(allowed.headers["content-security-policy"]).toContain(
      "img-src 'self' data: https://images.unsplash.com",
    );
    expect(allowed.headers["content-security-policy"]).toContain(
      "object-src 'none'",
    );
    expect(allowed.headers["access-control-allow-origin"]).toBe(
      "http://localhost:5173",
    );
    expect(other.headers["access-control-allow-origin"]).toBeUndefined();
  });

  it("returns a safe 500 response from the centralized error handler", async () => {
    const failingApp = express();
    failingApp.get("/failure", () => {
      throw new Error("sensitive detail");
    });
    failingApp.use(errorHandler);

    const response = await request(failingApp).get("/failure");

    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      success: false,
      message: "Internal server error",
    });
    expect(response.text).not.toContain("sensitive detail");
  });

  it("classifies malformed and excessive JSON payloads safely", async () => {
    const malformed = await request(app)
      .post("/api/auth/login")
      .set("Content-Type", "application/json")
      .send('{"email":');
    const excessive = await request(app)
      .post("/api/auth/login")
      .send({ payload: "x".repeat(110_000) });

    expect(malformed.status).toBe(400);
    expect(malformed.body).toEqual({
      success: false,
      message: "Malformed JSON request",
    });
    expect(excessive.status).toBe(413);
    expect(excessive.body).toEqual({
      success: false,
      message: "Request body is too large",
    });
  });

  it("rate limits repeated authentication attempts with a clear response", async () => {
    const options = {
      corsOrigin: "http://localhost:5173",
      jwt: {
        secret: "test-secret-that-is-longer-than-32-characters",
        expiresIn: "1h",
      },
      authRateLimit: { windowMs: 60_000, max: 2 },
    };
    const limitedApp = createApp(options);
    const attempts = await Promise.all(
      Array.from({ length: 3 }, () =>
        request(limitedApp).post("/api/auth/login").send({}),
      ),
    );

    expect(attempts.slice(0, 2).every(({ status }) => status === 400)).toBe(
      true,
    );
    expect(attempts[2]?.status).toBe(429);
    expect(attempts[2]?.body).toEqual({
      success: false,
      message: "Too many authentication attempts; try again later",
    });
  });

  it("rate limits business APIs without blocking health probes", async () => {
    const options = {
      corsOrigin: "http://localhost:5173",
      jwt: {
        secret: "test-secret-that-is-longer-than-32-characters",
        expiresIn: "1h",
      },
      apiRateLimit: { windowMs: 60_000, max: 1 },
    };
    const limitedApp = createApp(options);

    expect((await request(limitedApp).get("/api/health")).status).toBe(200);
    expect((await request(limitedApp).get("/api/health")).status).toBe(200);
    expect((await request(limitedApp).get("/api/not-found")).status).toBe(404);
    const limited = await request(limitedApp).get("/api/not-found");
    expect(limited.status).toBe(429);
    expect(limited.body.message).toMatch(/too many requests/i);
  });

  it("does not write query-string values to request logs", async () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);
    await request(app).get("/not-found?name=sensitive-search-value");

    expect(info).toHaveBeenCalled();
    expect(JSON.stringify(info.mock.calls)).not.toContain(
      "sensitive-search-value",
    );
    info.mockRestore();
  });
});
