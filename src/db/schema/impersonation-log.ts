import { pgTable, timestamp, uuid } from "drizzle-orm/pg-core";

/** Mirrors supabase/migrations/0011_impersonation_log.sql. */
export const impersonationLog = pgTable("impersonation_log", {
  id: uuid("id").primaryKey().defaultRandom(),
  adminUserId: uuid("admin_user_id").notNull(),
  targetUserId: uuid("target_user_id").notNull(),
  startedAt: timestamp("started_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  endedAt: timestamp("ended_at", { withTimezone: true }),
});
