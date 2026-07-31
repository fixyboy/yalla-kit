import type { PaymentProviderId } from "@/config/plans.config";

/**
 * Credit packs - the single source of truth for one-time credit purchases.
 *
 * Pack names/descriptions are NOT here: they live in
 * messages/{en,ar}.json under `credits.packs.<id>` so they're bilingual.
 *
 * `providerIds` maps each pack to a ONE-TIME checkout id per payment
 * provider (Stripe one-time price ids, Polar one-time product ids). Fill
 * these when you connect a provider. Until then the credits page renders
 * and buy buttons fail with a clear "not configured" error.
 */

export type CreditPackId = "starter" | "growth" | "scale";

/** Product-specific ledgers. Add a value here before introducing a new
 * usage meter so customer and admin screens stay type-safe. */
export const creditTypes = ["standard"] as const;

export type CreditType = (typeof creditTypes)[number];

export interface CreditPack {
  id: CreditPackId;
  /** How many credits this pack grants. */
  credits: number;
  /** Display price in USD. */
  price: number;
  /** What the credits are for, e.g. "ai_generation". Matches the ledger's credit_type column. */
  creditType: CreditType;
  providerIds: Partial<Record<PaymentProviderId, string>>;
  /** Days after grant before these credits expire. Unset = never expires. */
  expiresInDays?: number;
}

export const creditPacks: readonly CreditPack[] = [
  {
    id: "starter",
    credits: 100,
    price: 9,
    creditType: "standard",
    providerIds: {},
  },
  {
    id: "growth",
    credits: 500,
    price: 29,
    creditType: "standard",
    providerIds: {},
  },
  {
    id: "scale",
    credits: 2000,
    price: 99,
    creditType: "standard",
    providerIds: {},
  },
] as const;

export function getCreditPack(id: string): CreditPack | null {
  return creditPacks.find((p) => p.id === id) ?? null;
}

/**
 * Reverse lookup used by payment webhooks: which credit pack does a
 * provider price/product id belong to?
 */
export function findPackByProviderId(
  provider: PaymentProviderId,
  providerPriceId: string,
  source: readonly CreditPack[] = creditPacks,
): CreditPack | null {
  for (const pack of source) {
    if (pack.providerIds[provider] === providerPriceId) return pack;
  }
  return null;
}
