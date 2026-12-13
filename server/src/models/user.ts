import { model, Schema } from "mongoose";
import { hashPassword as createPasswordHash } from "../services/password.js";

export type UserRole = "user" | "admin";

export interface UserDocument {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<UserDocument>(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Email must be valid"],
    },
    password: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
      required: true,
    },
  },
  { timestamps: true },
);

userSchema.pre("save", async function hashModifiedPassword() {
  if (this.isModified("password")) {
    this.password = await createPasswordHash(this.password);
  }
});

export const User = model<UserDocument>("User", userSchema);
