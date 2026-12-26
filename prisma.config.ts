import fs from "node:fs";
import path from "node:path";
import type { PrismaConfig } from "prisma";

const nodeEnv = process.env.NODE_ENV || "development";
const candidateEnvFiles =
  nodeEnv === "production"
    ? [".env.production.local", ".env.production", ".env"]
    : [".env.local", ".env.development.local", ".env.development", ".env"];

for (const envFile of candidateEnvFiles) {
  const fullPath = path.resolve(envFile);
  if (fs.existsSync(fullPath) && typeof process.loadEnvFile === "function") {
    process.loadEnvFile(fullPath);
  }
}

export default {
  schema: path.join("prisma", "schema.prisma"),
} satisfies PrismaConfig;
