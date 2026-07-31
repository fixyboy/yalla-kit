import "server-only";

import Stripe from "stripe";
import { getStripeEnv, getStripeWebhookSecret } from "@/lib/env";
import {
  findPlanByProviderId,
  getPlan,
  type PlanId,
} from "@/config/plans.config";
import { getCreditPack } from "@/config/credits.config";
import type {
  CreditGrant,
  PaymentProvider,
  SubscriptionUpdate,
  WebhookUpdate,
} from "../types";

let _stripe: Stripe | null = null;

function getStripe(): Stripe {
  _stripe ??= new Stripe(getStripeEnv().secretKey);
  return _stripe;
}

/** Subscription statuses that no longer grant access to a paid plan. */
const ENDED_STATUSES = new Set(["canceled", "unpaid", "incomplete_expired"]);

export const stripeProvider: PaymentProvider = {
  id: "stripe",

  async createCheckoutUrl({
    userId,
    email,
    planId,
    interval,
    successUrl,
    cancelUrl,
  }) {
    const price = getPlan(planId).providerIds.stripe?.[interval];
    if (!price) {
      throw new Error(
        `No Stripe price id configured for plan "${planId}" (${interval}). ` +
          "Fill plans.config.ts providerIds.stripe.",
      );
    }

    // No payment_method_types on purpose: Stripe picks eligible payment
    // methods dynamically from the dashboard configuration.
    const session = await getStripe().checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price, quantity: 1 }],
      customer_email: email,
      client_reference_id: userId,
      metadata: { userId, planId },
      subscription_data: { metadata: { userId, planId } },
      success_url: successUrl,
      cancel_url: cancelUrl,
    });

    if (!session.url) throw new Error("Stripe returned no checkout URL");
    return session.url;
  },

  async createPortalUrl({ customerId, returnUrl }) {
    const session = await getStripe().billingPortal.sessions.create({
      customer: customerId,
      return_url: returnUrl,
    });
    return session.url;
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
    // No payment_method_types on purpose: Stripe picks eligible payment
    // methods dynamically from the dashboard configuration.
    const session = await getStripe().checkout.sessions.create({
      mode: "payment",
      line_items: [{ price: providerPriceId, quantity: 1 }],
      customer_email: email,
      client_reference_id: userId,
      metadata: { userId, packId, credits: String(credits), kind: "credits" },
      success_url: successUrl,
      cancel_url: cancelUrl,
    });

    if (!session.url) throw new Error("Stripe returned no checkout URL");
    return session.url;
  },

  async parseWebhook(body, headers) {
    const event = await getStripe().webhooks.constructEventAsync(
      body,
      headers.get("stripe-signature") ?? "",
      getStripeWebhookSecret(),
    );

    // One-time credit purchases complete as a checkout session, tagged by
    // our own metadata so they don't collide with subscription checkouts.
    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      if (session.mode !== "payment" || session.metadata?.kind !== "credits") {
        return null;
      }

      const packId = session.metadata.packId ?? null;
      const credits = Number(session.metadata.credits ?? 0);

      return {
        kind: "credits",
        grant: {
          provider: "stripe",
          eventId: event.id,
          eventType: event.type,
          userId: session.metadata.userId ?? session.client_reference_id ?? null,
          packId,
          credits,
          creditType: getCreditPack(packId ?? "")?.creditType ?? "standard",
          paymentId:
            typeof session.payment_intent === "string"
              ? session.payment_intent
              : session.id,
          payload: event,
        } satisfies CreditGrant,
      } satisfies WebhookUpdate;
    }

    // Subscription lifecycle events carry everything the kit needs;
    // other checkout.session.completed events would be redundant.
    if (!event.type.startsWith("customer.subscription.")) return null;

    const sub = event.data.object as Stripe.Subscription;
    const item = sub.items.data[0];
    const priceId = item?.price.id ?? null;
    const match = priceId ? findPlanByProviderId("stripe", priceId) : null;
    const metadataPlanId = sub.metadata?.planId as PlanId | undefined;

    return {
      kind: "subscription",
      update: {
        provider: "stripe",
        eventId: event.id,
        eventType: event.type,
        userId: sub.metadata?.userId ?? null,
        customerId:
          typeof sub.customer === "string" ? sub.customer : sub.customer.id,
        subscriptionId: sub.id,
        priceId,
        planId: match?.plan.id ?? metadataPlanId ?? null,
        status: sub.status,
        interval: match?.interval ?? null,
        currentPeriodEnd: item?.current_period_end
          ? new Date(item.current_period_end * 1000)
          : null,
        cancelAtPeriodEnd: sub.cancel_at_period_end,
        ended:
          event.type === "customer.subscription.deleted" ||
          ENDED_STATUSES.has(sub.status),
        payload: event,
      } satisfies SubscriptionUpdate,
    } satisfies WebhookUpdate;
  },
};
