import { Router } from "express";
import { login, me, register } from "../controllers/authController.js";
import { authenticate } from "../middleware/authenticate.js";
import { validateBody } from "../middleware/validateBody.js";
import type { TokenConfig } from "../services/token.js";
import { loginSchema } from "../validation/login.js";
import { registrationSchema } from "../validation/registration.js";

export function createAuthRouter(config: TokenConfig): Router {
  const router = Router();

  router.post("/register", validateBody(registrationSchema), register(config));
  router.post("/login", validateBody(loginSchema), login(config));
  router.get("/me", authenticate(config.secret), me);
  return router;
}
