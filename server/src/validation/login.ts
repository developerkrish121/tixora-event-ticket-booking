import { z } from "zod";
import { isWithinBcryptLimit } from "../services/password.js";

export const loginSchema = z
  .object({
    email: z.string().trim().toLowerCase().email(),
    password: z.string().min(1).refine(isWithinBcryptLimit, {
      message: "Password must not exceed 72 bytes",
    }),
  })
  .strict();

export type LoginInput = z.infer<typeof loginSchema>;
