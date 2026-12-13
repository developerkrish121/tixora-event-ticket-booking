import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { loadEnvironment } from "../config/environment.js";
import { provisionAdmin } from "../services/provisionAdmin.js";
import { registrationSchema } from "../validation/registration.js";

async function run(): Promise<void> {
  const environment = loadEnvironment();
  const input = registrationSchema.parse({
    name: process.env.ADMIN_NAME,
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
  });

  await connectDatabase(environment.MONGODB_URI);
  try {
    await provisionAdmin(input);
    console.info("Admin account created");
  } finally {
    await disconnectDatabase();
  }
}

run().catch((error: unknown) => {
  console.error(
    error instanceof Error ? error.message : "Admin provisioning failed",
  );
  process.exitCode = 1;
});
