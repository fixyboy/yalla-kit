/**
 * Subscription plans - the single source of truth for pricing and quotas.
 *
 * Plan names/descriptions/features are NOT here: they live in
 * messages/{en,ar}.json under `pricing.plans.<id>` so they're bilingual.
 * A test enforces that every plan id has entries in both locales.
 *
 * `providerIds` maps each plan to checkout ids per payment provider.
 * Fill these when you connect Stripe or Polar. Regional gateways can be
 * added later through the provider adapter without changing plan ids.
 */

export type PlanId = "free" | "pro" | "business";

export type BillingInterval = "monthly" | "yearly";

/** The payment-provider boundary requested for this build. */
export const configuredPaymentProviders = ["stripe", "polar"] as const;

export type PaymentProviderId = (typeof configuredPaymentProviders)[number];

export interface Plan {
  id: PlanId;
  /** Display price in USD. null = free or custom. */
  monthlyPrice: number | null;
  yearlyPrice: number | null;
  /** Rename these to your product's real limits. */
  quotas: {
    projects: number;
    teamMembers: number;
  };
  providerIds: Partial<
    Record<
      PaymentProviderId,
      {
        monthly?: string;
        yearly?: string;
      }
    >
  >;
  /** Visually emphasized on the pricing page. */
  highlighted?: boolean;
}

export const plans: readonly Plan[] = [
  {
    id: "free",
    monthlyPrice: null,
    yearlyPrice: null,
    quotas: { projects: 1, teamMembers: 1 },
    providerIds: {},
  },
  {
    id: "pro",
    monthlyPrice: 19,
    yearlyPrice: 190,
    quotas: { projects: 10, teamMembers: 5 },
    providerIds: {},
    highlighted: true,
  },
  {
    id: "business",
    monthlyPrice: 49,
    yearlyPrice: 490,
    quotas: { projects: 100, teamMembers: 25 },
    providerIds: {},
  },
] as const;

export const defaultPlanId: PlanId = "free";

export function getPlan(id: string): Plan {
  return plans.find((p) => p.id === id) ?? getPlan(defaultPlanId);
}

/**
 * Reverse lookup used by payment webhooks: which plan and interval does a
 * provider price/product id belong to?
 */
export function findPlanByProviderId(
  provider: PaymentProviderId,
  providerPlanId: string,
  source: readonly Plan[] = plans,
): { plan: Plan; interval: BillingInterval } | null {
  for (const plan of source) {
    const ids = plan.providerIds[provider];
    if (!ids) continue;
    if (ids.monthly === providerPlanId) return { plan, interval: "monthly" };
    if (ids.yearly === providerPlanId) return { plan, interval: "yearly" };
  }
  return null;
}

/** Does at least one plan carry checkout ids for this provider? */
export function planHasProviderIds(
  plan: Plan,
  provider: PaymentProviderId,
  interval: BillingInterval,
): boolean {
  return Boolean(plan.providerIds[provider]?.[interval]);
}
