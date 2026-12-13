import express from "express";
import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";
import request from "supertest";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { connectDatabase, disconnectDatabase } from "../src/config/database.js";
import { loadEnvironment } from "../src/config/environment.js";
import { authenticate } from "../src/middleware/authenticate.js";
import { authorize } from "../src/middleware/authorize.js";
import { errorHandler } from "../src/middleware/errors.js";
import { User } from "../src/models/user.js";
import { signAuthToken } from "../src/services/token.js";

const environment = loadEnvironment();
const authConfig = {
  secret: "test-secret-that-is-longer-than-32-characters",
  expiresIn: "1h",
};
const app = createApp({
  corsOrigin: environment.CORS_ORIGIN,
  jwt: authConfig,
});
const createdUserIds: string[] = [];

async function createUser(role: "user" | "admin" = "user") {
  const user = await User.create({
    name: "Auth Test User",
    email: `auth.${randomUUID()}@example.com`,
    password: "secure-password",
    role,
  });
  createdUserIds.push(user.id);
  return user;
}

describe("authentication API", () => {
  beforeAll(async () => {
    await connectDatabase(environment.MONGODB_URI);
    await User.init();
  });

  afterEach(async () => {
    if (createdUserIds.length > 0) {
      await User.deleteMany({ _id: { $in: createdUserIds.splice(0) } });
    }
  });

  afterAll(async () => disconnectDatabase());

  it("logs in with normalized email and returns a safe user and JWT", async () => {
    const user = await createUser();
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: `  ${user.email.toUpperCase()}  `,
        password: "secure-password",
      });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      success: true,
      message: "Login successful",
      data: { user: { id: user.id, email: user.email, role: "user" } },
    });
    expect(response.body.data.token).toEqual(expect.any(String));
    expect(response.body.data.user).not.toHaveProperty("password");
  });

  it.each([
    [
      "unknown email",
      {
        email: `unknown.${randomUUID()}@example.com`,
        password: "secure-password",
      },
    ],
    [
      "incorrect password",
      { email: "placeholder", password: "incorrect-password" },
    ],
  ])("returns the same error for %s", async (_case, credentials) => {
    const user = await createUser();
    const body = {
      ...credentials,
      email:
        credentials.email === "placeholder" ? user.email : credentials.email,
    };

    const response = await request(app)
      .post("/api/auth/login")
      .send(body ?? undefined);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      success: false,
      message: "Invalid email or password",
    });
  });

  it.each([
    [{ password: "secure-password" }, "email"],
    [{ email: "user@example.com" }, "password"],
    [{ email: "invalid", password: "secure-password" }, "email"],
    [{ email: "user@example.com", password: "a".repeat(73) }, "password"],
    [null, "body"],
  ])("rejects invalid login input", async (body, field) => {
    const response = await request(app)
      .post("/api/auth/login")
      .send(body ?? undefined);

    expect(response.status).toBe(400);
    expect(response.body.errors).toEqual(
      expect.arrayContaining([expect.objectContaining({ field })]),
    );
  });

  it("rejects role escalation through the login body", async () => {
    const user = await createUser();
    const response = await request(app).post("/api/auth/login").send({
      email: user.email,
      password: "secure-password",
      role: "admin",
    });

    expect(response.status).toBe(400);
  });

  it("returns the authenticated user's safe profile", async () => {
    const user = await createUser();
    const token = signAuthToken(user.id, authConfig);

    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.data.user).toMatchObject({
      id: user.id,
      email: user.email,
      role: "user",
    });
    expect(response.body.data.user).not.toHaveProperty("password");
  });

  it.each([[undefined], ["Basic token"], ["Bearer"], ["Bearer malformed"]])(
    "rejects missing or invalid authorization",
    async (authorization) => {
      const call = request(app).get("/api/auth/me");
      if (authorization) call.set("Authorization", authorization);

      const response = await call;

      expect(response.status).toBe(401);
      expect(response.body).toEqual({
        success: false,
        message: "Authentication required",
      });
    },
  );

  it("rejects expired and wrongly signed tokens", async () => {
    const user = await createUser();
    const expired = signAuthToken(user.id, { ...authConfig, expiresIn: "-1s" });
    const wrongSignature = jwt.sign({}, `${authConfig.secret}-wrong`, {
      subject: user.id,
      expiresIn: "1h",
    });

    for (const token of [expired, wrongSignature]) {
      const response = await request(app)
        .get("/api/auth/me")
        .set("Authorization", `Bearer ${token}`);
      expect(response.status).toBe(401);
    }
  });

  it("rejects an otherwise valid token after its user is deleted", async () => {
    const user = await createUser();
    const token = signAuthToken(user.id, authConfig);
    await User.deleteOne({ _id: user.id });
    createdUserIds.splice(createdUserIds.indexOf(user.id), 1);

    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(401);
  });

  it("enforces user and admin authorization server-side", async () => {
    const user = await createUser("user");
    const admin = await createUser("admin");
    const authorizationApp = express();
    authorizationApp.get(
      "/admin",
      authenticate(authConfig.secret),
      authorize("admin"),
      (_request, response) => response.json({ success: true }),
    );
    authorizationApp.use(errorHandler);

    const userResponse = await request(authorizationApp)
      .get("/admin")
      .set("Authorization", `Bearer ${signAuthToken(user.id, authConfig)}`);
    const adminResponse = await request(authorizationApp)
      .get("/admin")
      .set("Authorization", `Bearer ${signAuthToken(admin.id, authConfig)}`);

    expect(userResponse.status).toBe(403);
    expect(adminResponse.status).toBe(200);
  });
});
