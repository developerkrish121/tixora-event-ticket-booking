import { User } from "../models/user.js";
import type { RegistrationInput } from "../validation/registration.js";

export function registerUser(input: RegistrationInput) {
  return User.create(input);
}
