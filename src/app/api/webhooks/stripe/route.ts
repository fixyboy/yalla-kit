import { after, NextResponse } from "next/server";
import { hasDatabaseEnv, hasStripeEnv } from "@/lib/env";
import { stripeProvider } from "@/lib/payments/providers/stripe";
import { applySubscriptionUpdate } from "@/lib/payments/apply-subscription-update";
import { applyCreditGrant } from "@/lib/payments/apply-credit-grant";
import { sendPaymentNotification } from "@/lib/email/payment-notifications";

/**
 * Stripe webhook: signature-verified, idempotent (webhook_events unique
 * event id), updates subscriptions + profiles.plan_id via Drizzle.
 * Local testing: stripe listen --forward-to localhost:3000/api/webhooks/stripe
 */
export async function POST(request: Request) {
  if (!hasStripeEnv() || !hasDatabaseEnv()) {
    return NextResponse.json({ error: "not-configured" }, { status: 503 });
  }

  const body = await request.text();

  let parsed;
  try {
    parsed = await stripeProvider.parseWebhook(body, request.headers);
  } catch {
    return NextResponse.json({ error: "invalid-signature" }, { status: 400 });
  }

  if (!parsed) {
    // An event type the kit does not handle; acknowledge it.
    return NextResponse.json({ received: true });
  }

  try {
    const result =
      parsed.kind === "subscription"
        ? await applySubscriptionUpdate(parsed.update)
        : await applyCreditGrant(parsed.grant);
    if (result === "applied") {
      after(() => sendPaymentNotification(parsed));
    }
    return NextResponse.json({ received: true, result });
  } catch (error) {
    // 500 makes Stripe retry, which is what we want for transient failures.
    console.error("stripe webhook failed", error);
    return NextResponse.json({ error: "processing-failed" }, { status: 500 });
  }
}
