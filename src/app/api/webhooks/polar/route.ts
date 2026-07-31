import { after, NextResponse } from "next/server";
import { hasDatabaseEnv, hasPolarEnv } from "@/lib/env";
import { polarProvider } from "@/lib/payments/providers/polar";
import { applySubscriptionUpdate } from "@/lib/payments/apply-subscription-update";
import { applyCreditGrant } from "@/lib/payments/apply-credit-grant";
import { sendPaymentNotification } from "@/lib/email/payment-notifications";

/**
 * Polar webhook: signature-verified (standard webhooks), idempotent,
 * updates subscriptions + profiles.plan_id via Drizzle.
 */
export async function POST(request: Request) {
  if (!hasPolarEnv() || !hasDatabaseEnv()) {
    return NextResponse.json({ error: "not-configured" }, { status: 503 });
  }

  const body = await request.text();

  let parsed;
  try {
    parsed = await polarProvider.parseWebhook(body, request.headers);
  } catch {
    return NextResponse.json({ error: "invalid-signature" }, { status: 400 });
  }

  if (!parsed) {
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
    console.error("polar webhook failed", error);
    return NextResponse.json({ error: "processing-failed" }, { status: 500 });
  }
}
