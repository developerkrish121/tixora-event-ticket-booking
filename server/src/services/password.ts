import bcrypt from "bcrypt";

const passwordWorkFactor = 10;

export function isWithinBcryptLimit(password: string): boolean {
  return Buffer.byteLength(password, "utf8") <= 72;
}

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, passwordWorkFactor);
}

export function verifyPassword(
  password: string,
  hash: string,
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}
