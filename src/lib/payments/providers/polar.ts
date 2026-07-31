import "server-only";

import { Polar } from "@polar-sh/sdk";
import { validateEvent } from "@polar-sh/sdk/webhooks";
import { getPolarEnv, getPolarWebhookSecret } from "@/lib/env";
import {
  findPlanByProviderId,
  getPlan,
  type PlanId,
} from "@/config/plans.config";
import { findPackByProviderId, getCreditPack } from "@/config/credits.config";
import type {
  CreditGrant,
  PaymentProvider,
  SubscriptionUpdate,
  WebhookUpdate,
} from "../types";

let _polar: Polar | null = null;

function getPolar(): Polar {
  if (!_polar) {
    const { accessToken, server } = getPolarEnv();
    _polar = new Polar({ accessToken, server });
  }
  return _polar;
}

const SUBSCRIPTION_EVENTS = new Set([
  "subscription.created",
  "subscription.updated",
  "subscription.active",
  "subscription.canceled",
  "subscription.uncanceled",
  "subscription.revoked",
]);

export const polarProvider: PaymentProvider = {
  id: "polar",

  async createCheckoutUrl({
    userId,
    email,
    planId,
    interval,
    successUrl,
    cancelUrl,
  }) {
    const product = getPlan(planId).providerIds.polar?.[interval];
    if (!product) {
      throw new Error(
        `No Polar product id configured for plan "${planId}" (${interval}). ` +
          "Fill plans.config.ts providerIds.polar.",
      );
    }

    const checkout = await getPolar().checkouts.create({
      products: [product],
      customerEmail: email,
      // Ties the Polar customer to our auth user id.
      externalCustomerId: userId,
      metadata: { userId, planId, interval },
      successUrl,
      // Polar has no separate cancel URL; the customer just goes back.
      returnUrl: cancelUrl,
    });

    return checkout.url;
  },

  async createPortalUrl({ customerId }) {
    const session = await getPolar().customerSessions.create({ customerId });
    return session.customerPortalUrl;
  },

  async createCreditCheckoutUrl({
    userId,
    email,
    packId,
    credits,
    providerPriceId,
    successUrl,
    cancelUrl,
  }) {
    const checkout = await getPolar().checkouts.create({
      products: [providerPriceId],
      customerEmail: email,
      // Ties the Polar customer to our auth user id.
      externalCustomerId: userId,
      metadata: { userId, packId, credits: String(credits), kind: "credits" },
      successUrl,
      // Polar has no separate cancel URL; the customer just goes back.
      returnUrl: cancelUrl,
    });

    return checkout.url;
  },

  async parseWebhook(body, headers) {
    // Throws WebhookVerificationError on a bad signature.
    const event = validateEvent(
      body,
      Object.fromEntries(headers.entries()),
      getPolarWebhookSecret(),
    );

    if (event.type === "order.paid") {
      const order = event.data;
      const metadata = order.metadata as
        | { userId?: string; packId?: string; credits?: string; kind?: string }
        | undefined;

      const isCreditsOrder = metadata?.kind === "credits";
      const fallbackPack = isCreditsOrder
        ? null
        : order.productId
          ? findPackByProviderId("polar", order.productId)
          : null;

      if (!isCreditsOrder && !fallbackPack) return null;

      const packId = metadata?.packId ?? fallbackPack?.id ?? null;
      const credits = metadata?.credits
        ? Number(metadata.credits)
        : (fallbackPack?.credits ?? 0);

      return {
        kind: "credits",
        grant: {
          provider: "polar",
          eventId:
            headers.get("webhook-id") ?? `polar_${order.id}_${event.type}`,
          eventType: event.type,
          userId: order.customer?.externalId ?? metadata?.userId ?? null,
          packId,
          credits,
          creditType: getCreditPack(packId ?? "")?.creditType ?? "standard",
          paymentId: order.id,
          payload: event,
        } satisfies CreditGrant,
      } satisfies WebhookUpdate;
    }

    if (!SUBSCRIPTION_EVENTS.has(event.type)) return null;

    const sub = event.data as Extract<
      typeof event,
      { type: "subscription.updated" }
    >["data"];

    const match = findPlanByProviderId("polar", sub.productId);
    const metadataPlanId = sub.metadata?.planId as PlanId | undefined;

    return {
      kind: "subscription",
      update: {
        provider: "polar",
        eventId: headers.get("webhook-id") ?? `polar_${sub.id}_${event.type}`,
        eventType: event.type,
        userId: sub.customer?.externalId ?? null,
        customerId: sub.customerId,
        subscriptionId: sub.id,
        priceId: sub.productId,
        planId: match?.plan.id ?? metadataPlanId ?? null,
        status: sub.status,
        interval:
          match?.interval ??
          (sub.recurringInterval === "year" ? "yearly" : "monthly"),
        currentPeriodEnd: sub.currentPeriodEnd
          ? new Date(sub.currentPeriodEnd)
          : null,
        cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
        // "canceled" in Polar still grants access until the period ends;
        // access is truly gone on revocation or when endedAt is set.
        ended: event.type === "subscription.revoked" || Boolean(sub.endedAt),
        payload: event,
      } satisfies SubscriptionUpdate,
    } satisfies WebhookUpdate;
  },
};
