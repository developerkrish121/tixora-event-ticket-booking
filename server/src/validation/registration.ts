import { z } from "zod";
import { isWithinBcryptLimit } from "../services/password.js";

export const registrationSchema = z
  .object({
    name: z.string().trim().min(2).max(100),
    email: z.string().trim().toLowerCase().email(),
    password: z.string().min(8).refine(isWithinBcryptLimit, {
      message: "Password must not exceed 72 bytes",
    }),
  })
  .strict();

export type RegistrationInput = z.infer<typeof registrationSchema>;
