import { describe, expect, it } from "vitest";
import {
  loadEnvironment,
  parseEnvironment,
} from "../src/config/environment.js";

describe("environment configuration", () => {
  it("loads the required MongoDB URI from the workspace root environment", () => {
    const environment = loadEnvironment();

    expect(environment.MONGODB_URI).toBeTruthy();
  });

  it("reports missing required configuration clearly", () => {
    expect(() => parseEnvironment({ NODE_ENV: "test" })).toThrow(
      /MONGODB_URI.*required/i,
    );
  });

  it.each([
    [{ MONGODB_URI: "mongodb://localhost/app", PORT: "0" }, "PORT"],
    [
      { MONGODB_URI: "mongodb://localhost/app", CORS_ORIGIN: "not-a-url" },
      "CORS_ORIGIN",
    ],
    [{ MONGODB_URI: "" }, "MONGODB_URI"],
  ])("rejects invalid values", (values, field) => {
    expect(() => parseEnvironment(values)).toThrow(new RegExp(field));
  });

  it("requires a sufficiently strong JWT secret", () => {
    expect(() =>
      parseEnvironment({
        MONGODB_URI: "mongodb://localhost/app",
        JWT_SECRET: "short",
      }),
    ).toThrow(/JWT_SECRET/);
  });

  it("rejects an invalid JWT expiry", () => {
    expect(() =>
      parseEnvironment({
        MONGODB_URI: "mongodb://localhost/app",
        JWT_SECRET: "a-secret-that-is-at-least-32-characters",
        JWT_EXPIRES_IN: "never",
      }),
    ).toThrow(/JWT_EXPIRES_IN/);
  });

  it("requires explicit production CORS and rejects the placeholder secret", () => {
    expect(() =>
      parseEnvironment({
        NODE_ENV: "production",
        MONGODB_URI: "mongodb://localhost/app",
        JWT_SECRET: "a-secret-that-is-at-least-32-characters",
      }),
    ).toThrow(/CORS_ORIGIN/);
    expect(() =>
      parseEnvironment({
        NODE_ENV: "production",
        MONGODB_URI: "mongodb://localhost/app",
        JWT_SECRET: "replace-with-at-least-32-random-characters",
        CORS_ORIGIN: "https://tickets.example.com",
      }),
    ).toThrow(/JWT_SECRET/);
  });
});
