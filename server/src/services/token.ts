import jwt, { type SignOptions } from "jsonwebtoken";
import { Types } from "mongoose";

export interface TokenConfig {
  secret: string;
  expiresIn: string;
}

export function signAuthToken(userId: string, config: TokenConfig): string {
  return jwt.sign({}, config.secret, {
    algorithm: "HS256",
    subject: userId,
    expiresIn: config.expiresIn as SignOptions["expiresIn"],
  });
}

export function verifyAuthToken(
  token: string,
  secret: string,
): { userId: string } {
  const payload = jwt.verify(token, secret, { algorithms: ["HS256"] });
  if (
    typeof payload === "string" ||
    typeof payload.sub !== "string" ||
    typeof payload.exp !== "number" ||
    !Types.ObjectId.isValid(payload.sub)
  ) {
    throw new Error("Invalid token claims");
  }
  return { userId: payload.sub };
}
