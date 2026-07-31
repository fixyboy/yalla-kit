import {
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

/**
 * Mirrors supabase/migrations/0008_credit_transactions.sql.
 * The credits feature is optional: appConfig.features.credits gates the UI.
 */
export const creditTransactions = pgTable("credit_transactions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull(),
  /** "credit" | "debit" | "expired" (check-constrained in SQL). */
  type: text("type").notNull(),
  /** What the credits are for, e.g. "ai_generation". */
  creditType: text("credit_type").notNull(),
  /** Positive amount; the type column carries the sign. */
  amount: integer("amount").notNull(),
  /** Provider payment id for idempotent grants (unique when present). */
  paymentId: text("payment_id").unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});
