import {
  boolean,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

/** Mirrors supabase/migrations/0001 + 0005 + 0009 (profiles). */
export const profiles = pgTable("profiles", {
  userId: uuid("user_id").primaryKey(),
  email: text("email"),
  fullName: text("full_name"),
  locale: text("locale").notNull().default("ar"),
  planId: text("plan_id").notNull().default("free"),
  isAdmin: boolean("is_admin").notNull().default(false),
  avatarUrl: text("avatar_url"),
  welcomedAt: timestamp("welcomed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});
