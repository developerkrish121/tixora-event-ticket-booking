import jwt from "jsonwebtoken";
import { Types } from "mongoose";
import { describe, expect, it } from "vitest";
import { signAuthToken, verifyAuthToken } from "../src/services/token.js";

const secret = "test-secret-that-is-longer-than-32-characters";
const userId = new Types.ObjectId().toString();

describe("JWT service", () => {
  it("signs and verifies a token with the user ID as subject", () => {
    const token = signAuthToken(userId, { secret, expiresIn: "1h" });

    expect(verifyAuthToken(token, secret)).toEqual({ userId });
  });

  it("rejects a token signed with another secret", () => {
    const token = signAuthToken(userId, { secret, expiresIn: "1h" });

    expect(() => verifyAuthToken(token, `${secret}-different`)).toThrow();
  });

  it("rejects expired, malformed, and incomplete tokens", () => {
    const expired = signAuthToken(userId, { secret, expiresIn: "-1s" });
    const missingSubject = jwt.sign({}, secret, { expiresIn: "1h" });
    const invalidSubject = jwt.sign({ sub: "not-an-object-id" }, secret, {
      expiresIn: "1h",
    });

    expect(() => verifyAuthToken(expired, secret)).toThrow();
    expect(() => verifyAuthToken("not-a-token", secret)).toThrow();
    expect(() => verifyAuthToken(missingSubject, secret)).toThrow();
    expect(() => verifyAuthToken(invalidSubject, secret)).toThrow();
  });

  it("rejects tokens signed with an unexpected algorithm", () => {
    const token = jwt.sign({}, secret, {
      algorithm: "HS512",
      subject: userId,
      expiresIn: "1h",
    });

    expect(() => verifyAuthToken(token, secret)).toThrow();
  });
});
