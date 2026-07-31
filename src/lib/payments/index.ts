import "server-only";

import { hasPolarEnv, hasStripeEnv } from "@/lib/env";
import {
  planHasProviderIds,
  type BillingInterval,
  type Plan,
} from "@/config/plans.config";
import type { CreditPack } from "@/config/credits.config";
import type { PaymentProvider, PaymentProviderId } from "./types";
import { stripeProvider } from "./providers/stripe";
import { polarProvider } from "./providers/polar";

export type {
  PaymentProvider,
  PaymentProviderId,
  SubscriptionUpdate,
  CreditGrant,
  CreditCheckoutParams,
  WebhookUpdate,
} from "./types";

const providers: Record<PaymentProviderId, PaymentProvider> = {
  stripe: stripeProvider,
  polar: polarProvider,
};

function isConfigured(id: PaymentProviderId): boolean {
  return id === "stripe" ? hasStripeEnv() : hasPolarEnv();
}

export function getPaymentProvider(id: PaymentProviderId): PaymentProvider {
  return providers[id];
}

/** All providers whose env keys are present, in preference order. */
export function getConfiguredProviders(): PaymentProvider[] {
  return (Object.keys(providers) as PaymentProviderId[])
    .filter(isConfigured)
    .map((id) => providers[id]);
}

/**
 * Picks the provider for a checkout: the explicitly requested one when
 * given, otherwise the first configured provider that has checkout ids
 * for this plan and interval. Returns null when nothing is wired up yet.
 */
export function resolveCheckoutProvider(
  plan: Plan,
  interval: BillingInterval,
  requested?: PaymentProviderId,
): PaymentProvider | null {
  if (requested) {
    return isConfigured(requested) &&
      planHasProviderIds(plan, requested, interval)
      ? providers[requested]
      : null;
  }
  return (
    getConfiguredProviders().find((p) =>
      planHasProviderIds(plan, p.id, interval),
    ) ?? null
  );
}

/**
 * Picks the provider for a credit pack checkout: the explicitly requested
 * one when given, otherwise the first configured provider that has a
 * checkout id for this pack. Returns null when nothing is wired up yet.
 */
export function resolveCreditsProvider(
  pack: CreditPack,
  requested?: PaymentProviderId,
): PaymentProvider | null {
  if (requested) {
    return isConfigured(requested) && Boolean(pack.providerIds[requested])
      ? providers[requested]
      : null;
  }
  return (
    getConfiguredProviders().find((p) => Boolean(pack.providerIds[p.id])) ??
    null
  );
}
