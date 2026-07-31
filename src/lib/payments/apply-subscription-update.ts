import "server-only";

import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { profiles, subscriptions, webhookEvents } from "@/db/schema";
import { defaultPlanId } from "@/config/plans.config";
import type { SubscriptionUpdate } from "./types";

export type ApplyResult = "applied" | "duplicate" | "unattributed";

/**
 * Applies one normalized webhook event to the database, idempotently:
 *
 * 1. Log the event in webhook_events; the unique (provider, event_id)
 *    rejects replays before anything else happens.
 * 2. Upsert the subscriptions row keyed by (provider, subscription_id).
 * 3. Move profiles.plan_id: up when the subscription is active, down to
 *    the default plan when it ended. Intermediate states (past_due...)
 *    leave the plan untouched; the provider retries payment first.
 *
 * Events can arrive out of order; last-write-wins is acceptable here
 * because every terminal provider state re-sends the full snapshot.
 */
export async function applySubscriptionUpdate(
  update: SubscriptionUpdate,
): Promise<ApplyResult> {
  const db = getDb();

  const logged = await db
    .insert(webhookEvents)
    .values({
      provider: update.provider,
      eventId: update.eventId,
      eventType: update.eventType,
      payload: update.payload,
    })
    .onConflictDoNothing()
    .returning({ id: webhookEvents.id });

  if (logged.length === 0) return "duplicate";
  const logId = logged[0].id;

  // Events after the checkout (renewals, cancellations) may not carry our
  // user id; recover it from the subscription row the first event created.
  let userId = update.userId;
  if (!userId) {
    const existing = await db
      .select({ userId: subscriptions.userId })
      .from(subscriptions)
      .where(
        and(
          eq(subscriptions.provider, update.provider),
          eq(subscriptions.subscriptionId, update.subscriptionId),
        ),
      )
      .limit(1);
    userId = existing[0]?.userId ?? null;
  }

  if (!userId) {
    // Logged but not attributable (e.g. a subscription created outside the
    // app). Leave processed_at empty so it stands out when debugging.
    return "unattributed";
  }

  const planId = update.planId ?? defaultPlanId;

  await db
    .insert(subscriptions)
    .values({
      userId,
      provider: update.provider,
      customerId: update.customerId,
      subscriptionId: update.subscriptionId,
      priceId: update.priceId,
      planId,
      status: update.status,
      interval: update.interval,
      currentPeriodEnd: update.currentPeriodEnd,
      cancelAtPeriodEnd: update.cancelAtPeriodEnd,
    })
    .onConflictDoUpdate({
      target: [subscriptions.provider, subscriptions.subscriptionId],
      set: {
        customerId: update.customerId,
        priceId: update.priceId,
        planId,
        status: update.status,
        interval: update.interval,
        currentPeriodEnd: update.currentPeriodEnd,
        cancelAtPeriodEnd: update.cancelAtPeriodEnd,
        updatedAt: new Date(),
      },
    });

  if (update.ended) {
    await db
      .update(profiles)
      .set({ planId: defaultPlanId })
      .where(eq(profiles.userId, userId));
  } else if (update.status === "active" || update.status === "trialing") {
    await db
      .update(profiles)
      .set({ planId })
      .where(eq(profiles.userId, userId));
  }

  await db
    .update(webhookEvents)
    .set({ processedAt: new Date() })
    .where(eq(webhookEvents.id, logId));

  return "applied";
}
