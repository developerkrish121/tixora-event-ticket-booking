import type { RequestHandler } from "express";
import { User } from "../models/user.js";
import { loginUser } from "../services/loginUser.js";
import { registerUser } from "../services/registerUser.js";
import { signAuthToken, type TokenConfig } from "../services/token.js";
import type { LoginInput } from "../validation/login.js";
import type { RegistrationInput } from "../validation/registration.js";

export function register(config: TokenConfig): RequestHandler {
  return async (request, response, next) => {
    try {
      const user = await registerUser(request.body as RegistrationInput);

      response.status(201).json({
        success: true,
        message: "Registration successful",
        data: {
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            createdAt: user.createdAt,
            updatedAt: user.updatedAt,
          },
          token: signAuthToken(user.id, config),
        },
      });
    } catch (error) {
      next(error);
    }
  };
}

export function login(config: TokenConfig): RequestHandler {
  return async (request, response, next) => {
    try {
      const user = await loginUser(request.body as LoginInput);
      if (!user) {
        response
          .status(401)
          .json({ success: false, message: "Invalid email or password" });
        return;
      }
      response.json({
        success: true,
        message: "Login successful",
        data: {
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
          },
          token: signAuthToken(user.id, config),
        },
      });
    } catch (error) {
      next(error);
    }
  };
}

export const me: RequestHandler = async (request, response, next) => {
  try {
    const user = await User.findById(request.user!.id);
    if (!user) {
      response
        .status(401)
        .json({ success: false, message: "Authentication required" });
      return;
    }
    response.json({
      success: true,
      data: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};
