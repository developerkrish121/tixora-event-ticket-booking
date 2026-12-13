import { User } from "../models/user.js";
import type { LoginInput } from "../validation/login.js";
import { verifyPassword } from "./password.js";

export async function loginUser(input: LoginInput) {
  const user = await User.findOne({ email: input.email }).select("+password");
  if (!user || !(await verifyPassword(input.password, user.password)))
    return null;
  return user;
}
