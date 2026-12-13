import { z } from "zod";
const settings = z.object({
  JWT_SECRET: z.string().trim().min(32),
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  PORT: z
    .string()
    .regex(/^\d+$/)
    .default("5000")
    .transform(Number)
    .pipe(z.number().int().min(1).max(65535)),
  MONGODB_URI: z.string().regex(/^mongodb(?:\+srv)?:\/\/[^\s/?]+(?:[/?]\S*)?$/),
});
export function readConfig(env: NodeJS.ProcessEnv) {
  const result = settings.safeParse(env);
  if (!result.success) {
    const fields = result.error.issues.map((issue) => issue.path.join("."));
    throw new Error("Invalid server configuration: " + fields.join(", "));
  }
  const { PORT: port, NODE_ENV: mode, MONGODB_URI: uri } = result.data;
  return { port, mode, uri, jwtSecret: result.data.JWT_SECRET };
}
