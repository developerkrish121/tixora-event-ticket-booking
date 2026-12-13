import { config } from "dotenv";
import { fileURLToPath } from "node:url";
import { z } from "zod";

const rootEnvironmentPath = fileURLToPath(
  new URL("../../../.env", import.meta.url),
);

const environmentSchema = z
  .object({
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    PORT: z.coerce.number().int().positive().max(65_535).default(3000),
    MONGODB_URI: z
      .string({ error: "MONGODB_URI is required" })
      .min(1, "MONGODB_URI is required"),
    JWT_SECRET: z.string().min(32, "JWT_SECRET must be at least 32 characters"),
    JWT_EXPIRES_IN: z
      .string()
      .regex(/^\d+[smhd]$/, "JWT_EXPIRES_IN must be a duration such as 1h")
      .default("1h"),
    CORS_ORIGIN: z.string().url().optional(),
    AUTH_RATE_LIMIT_WINDOW_MS: z.coerce
      .number()
      .int()
      .min(1_000)
      .default(900_000),
    AUTH_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(20),
    API_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(300),
    TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(0),
  })
  .superRefine((values, context) => {
    if (values.NODE_ENV !== "production") return;
    if (!values.CORS_ORIGIN)
      context.addIssue({
        code: "custom",
        path: ["CORS_ORIGIN"],
        message: "CORS_ORIGIN is required in production",
      });
    if (values.JWT_SECRET === "replace-with-at-least-32-random-characters")
      context.addIssue({
        code: "custom",
        path: ["JWT_SECRET"],
        message: "JWT_SECRET must not use the example placeholder",
      });
  })
  .transform((values) => ({
    ...values,
    CORS_ORIGIN: values.CORS_ORIGIN ?? "http://localhost:5173",
  }));

export type Environment = z.infer<typeof environmentSchema>;

export function parseEnvironment(values: NodeJS.ProcessEnv): Environment {
  const result = environmentSchema.safeParse(values);
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${details}`);
  }
  return result.data;
}

export function loadEnvironment(): Environment {
  config({ path: rootEnvironmentPath, quiet: true });
  return parseEnvironment(process.env);
}
