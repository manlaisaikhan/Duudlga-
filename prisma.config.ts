import { config } from "dotenv";
import { defineConfig, env } from "prisma/config";

// Next.js stores local secrets in .env.local; Prisma CLI does not read it by itself.
config({ path: [".env.local", ".env"] });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: env("DATABASE_URL_UNPOOLED"),
  },
});
