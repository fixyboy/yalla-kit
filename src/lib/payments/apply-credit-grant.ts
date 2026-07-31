import "server-only";

import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { creditTransactions, webhookEvents } from "@/db/schema";
import { getCreditPack } from "@/config/credits.config";
import type { CreditGrant } from "./types";

export type ApplyGrantResult = "applied" | "duplicate" | "unattributed";

/**
 * Applies one normalized credit grant to the database, idempotently:
 *
 * 1. Log the event in webhook_events; the unique (provider, event_id)
 *    rejects replays before anything else happens.
 * 2. Bail out (unattributed) when the event carries no user id.
 * 3. Insert the ledger row into credit_transactions, keyed by the
 *    provider's payment id (unique-constrained) as a second, belt-and-braces
 *    idempotency guard.
 * 4. Mark the webhook_events row processed.
 */
export async function applyCreditGrant(
  grant: CreditGrant,
): Promise<ApplyGrantResult> {
  const db = getDb();

  const logged = await db
    .insert(webhookEvents)
    .values({
      provider: grant.provider,
      eventId: grant.eventId,
      eventType: grant.eventType,
      payload: grant.payload,
    })
    .onConflictDoNothing()
    .returning({ id: webhookEvents.id });

  if (logged.length === 0) return "duplicate";
  const logId = logged[0].id;

  if (!grant.userId) {
    // Logged but not attributable. Leave processed_at empty so it stands
    // out when debugging.
    return "unattributed";
  }

  const pack = grant.packId ? getCreditPack(grant.packId) : null;
  const expiresAt = pack?.expiresInDays
    ? new Date(Date.now() + pack.expiresInDays * 24 * 60 * 60 * 1000)
    : null;

  const inserted = await db
    .insert(creditTransactions)
    .values({
      userId: grant.userId,
      type: "credit",
      creditType: grant.creditType,
      amount: grant.credits,
      paymentId: grant.paymentId,
      expiresAt,
      metadata: { packId: grant.packId },
    })
    .onConflictDoNothing()
    .returning({ id: creditTransactions.id });

  if (inserted.length === 0) return "duplicate";

  await db
    .update(webhookEvents)
    .set({ processedAt: new Date() })
    .where(eq(webhookEvents.id, logId));

  return "applied";
}
