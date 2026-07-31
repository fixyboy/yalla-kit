import { pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

/** Mirrors supabase/migrations/0002_waitlist.sql. */
export const waitlist = pgTable("waitlist", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  name: text("name"),
  twitterAccount: text("twitter_account"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});
