import type { RequestHandler } from "express";
import type { UserRole } from "../models/user.js";

export function authorize(role: UserRole): RequestHandler {
  return (request, response, next) => {
    if (!request.user) {
      response.status(401).json({
        success: false,
        message: "Authentication required",
      });
      return;
    }
    if (request.user.role !== role) {
      response.status(403).json({ success: false, message: "Forbidden" });
      return;
    }
    next();
  };
}
