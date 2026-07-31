import { defineConfig } from "drizzle-kit";

/**
 * Drizzle is a TYPED QUERY LAYER only in this kit. The single source of
 * truth for schema stays in supabase/migrations/*.sql (append-only,
 * RLS-first, applied via the SQL Editor per the db-handler skill).
 * The files in src/db/schema mirror that SQL by hand. Do NOT run
 * `drizzle-kit generate`/`push`; this config exists for `drizzle-kit
 * studio` and `check` only.
 */
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "",
  },
});
