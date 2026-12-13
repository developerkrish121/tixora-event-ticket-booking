import { User } from "../models/user.js";
import type { RegistrationInput } from "../validation/registration.js";

export async function provisionAdmin(input: RegistrationInput) {
  if (await User.exists({ email: input.email })) {
    throw new Error("An account with this email already exists");
  }
  try {
    return await User.create({ ...input, role: "admin" });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      throw new Error("An account with this email already exists");
    }
    throw error;
  }
}
