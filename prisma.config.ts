// Lets the Prisma commands (db push, studio) read the same .env.local file
// Next.js uses, so the database URL lives in one place.
import { config } from "dotenv";
import { defineConfig } from "prisma/config";

config({ path: [".env.local", ".env"], quiet: true });

// `prisma generate` runs on every `npm install` and doesn't need a
// database, so a missing URL falls back to a placeholder. Anything that
// really connects (db push, studio) then fails with a clear message.
process.env.DATABASE_URL ??=
  "postgresql://not-configured:add-DATABASE_URL-to-env-local@localhost:5432/adeva";

export default defineConfig({
  schema: "prisma/schema.prisma",
});
