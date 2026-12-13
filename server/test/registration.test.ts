import bcrypt from "bcrypt";
import { randomUUID } from "node:crypto";
import request from "supertest";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { connectDatabase, disconnectDatabase } from "../src/config/database.js";
import { loadEnvironment } from "../src/config/environment.js";
import { User } from "../src/models/user.js";
import { verifyAuthToken } from "../src/services/token.js";

const environment = loadEnvironment();
const app = createApp({
  corsOrigin: environment.CORS_ORIGIN,
  jwt: {
    secret: "test-secret-that-is-longer-than-32-characters",
    expiresIn: "1h",
  },
});
const createdUserIds: string[] = [];

function uniqueEmail(prefix = "user"): string {
  return `${prefix}.${randomUUID()}@example.com`;
}

async function register(overrides: Record<string, unknown> = {}) {
  const response = await request(app)
    .post("/api/auth/register")
    .send({
      name: "Test User",
      email: uniqueEmail(),
      password: "secure-password",
      ...overrides,
    });

  if (response.status === 201) {
    createdUserIds.push(response.body.data.user.id as string);
  }
  return response;
}

describe("POST /api/auth/register", () => {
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

  it.each([
    [{ email: uniqueEmail(), password: "secure-password" }, "name"],
    [{ name: "Test User", password: "secure-password" }, "email"],
    [{ name: "Test User", email: uniqueEmail() }, "password"],
    [
      { name: "Test User", email: "invalid", password: "secure-password" },
      "email",
    ],
  ])("enforces required and valid model fields", async (values, field) => {
    await expect(new User(values).validate()).rejects.toMatchObject({
      errors: expect.objectContaining({ [field]: expect.anything() }),
    });
  });

  it("registers a user with the default role", async () => {
    const response = await register();

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      success: true,
      data: {
        user: { name: "Test User", role: "user" },
      },
    });
    expect(response.body.data.user).not.toHaveProperty("password");
    expect(response.body.data.token).toEqual(expect.any(String));
    expect(
      verifyAuthToken(
        response.body.data.token as string,
        "test-secret-that-is-longer-than-32-characters",
      ).userId,
    ).toBe(response.body.data.user.id);
  });

  it.each([
    [{ email: uniqueEmail(), password: "secure-password" }, "name"],
    [{ name: "Test User", password: "secure-password" }, "email"],
    [{ name: "Test User", email: uniqueEmail() }, "password"],
    [
      { name: "Test User", email: "invalid", password: "secure-password" },
      "email",
    ],
  ])("rejects missing or invalid fields", async (body, field) => {
    const response = await request(app).post("/api/auth/register").send(body);

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      success: false,
      message: "Validation failed",
    });
    expect(response.body.errors).toEqual(
      expect.arrayContaining([expect.objectContaining({ field })]),
    );
  });

  it("rejects a password shorter than eight characters", async () => {
    const response = await register({ password: "short" });

    expect(response.status).toBe(400);
    expect(response.body.errors).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: "password" })]),
    );
  });

  it("enforces bcrypt's 72-byte password boundary", async () => {
    expect((await register({ password: "a".repeat(72) })).status).toBe(201);

    const response = await register({ password: "a".repeat(73) });

    expect(response.status).toBe(400);
    expect(response.body.errors).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: "password" })]),
    );
  });

  it("normalizes email addresses", async () => {
    const localPart = `normalized.${randomUUID()}`;
    const response = await register({ email: `  ${localPart}@EXAMPLE.COM  ` });

    expect(response.status).toBe(201);
    expect(response.body.data.user.email).toBe(`${localPart}@example.com`);
    expect(
      await User.exists({ email: `${localPart}@example.com` }),
    ).not.toBeNull();
  });

  it("rejects duplicate email addresses", async () => {
    const email = uniqueEmail("duplicate");
    expect((await register({ email })).status).toBe(201);

    const response = await register({ email });

    expect(response.status).toBe(409);
    expect(response.body).toEqual({
      success: false,
      message: "Email is already registered",
    });
  });

  it("rejects case-insensitive duplicate email addresses", async () => {
    const email = uniqueEmail("case-duplicate");
    expect((await register({ email })).status).toBe(201);

    const response = await register({ email: email.toUpperCase() });

    expect(response.status).toBe(409);
  });

  it("stores a verifiable password hash and never returns it", async () => {
    const password = "another-secure-password";
    const response = await register({ password });
    const storedUser = await User.findById(response.body.data.user.id).select(
      "+password",
    );

    expect(storedUser?.password).not.toBe(password);
    expect(await bcrypt.compare(password, storedUser!.password)).toBe(true);
    expect(response.body.data.user).not.toHaveProperty("password");
  });

  it("does not hash an unchanged password again", async () => {
    const response = await register();
    const user = await User.findById(response.body.data.user.id).select(
      "+password",
    );
    const originalHash = user!.password;

    user!.name = "Renamed User";
    await user!.save();

    expect(user!.password).toBe(originalHash);
    expect(await bcrypt.compare("secure-password", user!.password)).toBe(true);
  });

  it("accepts admin only through trusted model usage and rejects invalid roles", async () => {
    const admin = await User.create({
      name: "Provisioned Admin",
      email: uniqueEmail("trusted-admin"),
      password: "secure-password",
      role: "admin",
    });
    createdUserIds.push(admin.id);
    expect(admin.role).toBe("admin");

    await expect(
      User.create({
        name: "Invalid Role",
        email: uniqueEmail("invalid-role"),
        password: "secure-password",
        role: "owner" as "user",
      }),
    ).rejects.toThrow();
  });

  it("does not allow a client to assign the admin role", async () => {
    const email = uniqueEmail("admin-attempt");
    const response = await register({ email, role: "admin" });

    expect(response.status).toBe(400);
    expect(await User.exists({ email })).toBeNull();
  });

  it("enforces unique normalized email addresses in MongoDB", async () => {
    const email = uniqueEmail("database-duplicate");
    const first = await User.create({
      name: "First User",
      email,
      password: "secure-password",
    });
    createdUserIds.push(first.id);

    await expect(
      User.create({
        name: "Second User",
        email: email.toUpperCase(),
        password: "secure-password",
      }),
    ).rejects.toMatchObject({ code: 11000 });
  });

  it("handles a concurrent duplicate-key race safely", async () => {
    const email = uniqueEmail("race");
    const responses = await Promise.all([
      request(app).post("/api/auth/register").send({
        name: "Race One",
        email,
        password: "secure-password",
      }),
      request(app).post("/api/auth/register").send({
        name: "Race Two",
        email,
        password: "secure-password",
      }),
    ]);
    const created = responses.find((response) => response.status === 201)!;
    createdUserIds.push(created.body.data.user.id as string);

    expect(responses.map((response) => response.status).sort()).toEqual([
      201, 409,
    ]);
  });
});
