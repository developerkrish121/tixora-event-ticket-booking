import type { RequestHandler } from "express";
import { User } from "../models/user.js";
import { verifyAuthToken } from "../services/token.js";

const unauthorized = { success: false, message: "Authentication required" };

export function authenticate(secret: string): RequestHandler {
  return async (request, response, next) => {
    const [scheme, token, extra] =
      request.headers.authorization?.split(" ") ?? [];
    if (scheme !== "Bearer" || !token || extra) {
      response.status(401).json(unauthorized);
      return;
    }

    try {
      const { userId } = verifyAuthToken(token, secret);
      const user = await User.findById(userId).select("role");
      if (!user) {
        response.status(401).json(unauthorized);
        return;
      }
      request.user = { id: user.id, role: user.role };
      next();
    } catch {
      response.status(401).json(unauthorized);
    }
  };
}
