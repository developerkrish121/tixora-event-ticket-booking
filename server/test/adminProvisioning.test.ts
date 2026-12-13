import bcrypt from "bcrypt";
import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { connectDatabase, disconnectDatabase } from "../src/config/database.js";
import { loadEnvironment } from "../src/config/environment.js";
import { User } from "../src/models/user.js";
import { provisionAdmin } from "../src/services/provisionAdmin.js";

const environment = loadEnvironment();
const createdUserIds: string[] = [];

describe("admin provisioning", () => {
  beforeAll(async () => connectDatabase(environment.MONGODB_URI));

  afterEach(async () => {
    if (createdUserIds.length > 0) {
      await User.deleteMany({ _id: { $in: createdUserIds.splice(0) } });
    }
  });

  afterAll(async () => disconnectDatabase());

  it("creates an admin and refuses to overwrite it", async () => {
    const input = {
      name: "Provisioned Admin",
      email: `provision.${randomUUID()}@example.com`,
      password: "secure-admin-password",
    };
    const admin = await provisionAdmin(input);
    createdUserIds.push(admin.id);

    expect(admin.role).toBe("admin");
    const stored = await User.findById(admin.id).select("+password");
    expect(await bcrypt.compare(input.password, stored!.password)).toBe(true);

    await expect(provisionAdmin(input)).rejects.toThrow(/already exists/i);
    expect((await User.findById(admin.id))?.role).toBe("admin");
  });
});
