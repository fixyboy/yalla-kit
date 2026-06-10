/**
 * Subscription plans - the single source of truth for pricing and quotas.
 *
 * Plan names/descriptions/features are NOT here: they live in
 * messages/{en,ar}.json under `pricing.plans.<id>` so they're bilingual.
 * A test enforces that every plan id has entries in both locales.
 *
 * `providerIds` maps each plan to checkout ids per payment provider.
 * Fill these when you connect a provider (Polar/Paddle as merchant of
 * record, or MENA gateways like Moyasar/Paymob). Until then the pricing
 * page renders and CTAs route to sign-in.
 */

export type PlanId = "free" | "pro" | "business";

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
  providerIds: {
    polar?: { monthly?: string; yearly?: string };
    paddle?: { monthly?: string; yearly?: string };
    moyasar?: { monthly?: string; yearly?: string };
    paymob?: { monthly?: string; yearly?: string };
  };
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
