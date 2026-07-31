import "server-only";

import { neon } from "@neondatabase/serverless";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-http";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { getDatabaseEnv } from "@/lib/env";
import { resolveDbDriver } from "./driver";
import * as schema from "./schema";

// Neon (neon-http) and postgres.js are both pg-core dialects: the query
// builder chains (insert/select/update, .returning(), and so on) are
// identical, only the raw driver result shape differs. Returning the
// shared base type here keeps callers of getDb() working the same way
// regardless of which driver is active, instead of TypeScript trying (and
// failing) to merge two differently shaped concrete database types.
type AppDatabase = PgDatabase<PgQueryResultHKT, typeof schema>;

/**
 * Drizzle over the Supabase Postgres via the session pooler. Connects as
 * the postgres role and BYPASSES RLS, so it must only run in server code
 * paths that already authenticated and authorized the caller (webhooks,
 * admin panel, background work). User-context reads keep going through
 * supabase-js under RLS.
 *
 * Lazy singleton: importing this module is free; the connection is only
 * opened on first query, and a helpful error is thrown if DATABASE_URL
 * is missing.
 *
 * Neon is supported as an alternative driver for the same typed query
 * layer, for bringing your own Postgres instead of Supabase's. Auth,
 * profiles, and RLS still live in Supabase either way. The driver is
 * auto-detected from a `.neon.tech` DATABASE_URL, or forced with the
 * DATABASE_DRIVER env var (see resolveDbDriver in ./driver).
 */
let _db: AppDatabase | null = null;

function createDb(): AppDatabase {
  const { databaseUrl } = getDatabaseEnv();
  const driver = resolveDbDriver(databaseUrl, process.env.DATABASE_DRIVER);
  if (driver === "neon") {
    const client = neon(databaseUrl);
    return drizzleNeon(client, { schema });
  }
  // prepare:false is required for Supabase's transaction pooler and safe
  // for the session pooler.
  const client = postgres(databaseUrl, { prepare: false });
  return drizzle(client, { schema });
}

export function getDb() {
  _db ??= createDb();
  return _db;
}

export { schema };
