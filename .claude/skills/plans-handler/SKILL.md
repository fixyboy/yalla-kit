---
name: plans-handler
description: Manage subscription plans, pricing, quotas, and the pricing page. Use when changing tiers, prices, limits, or plan-gated features.
---

# Plans Handler

## Where things live

- `src/config/plans.config.ts` - ids, prices, quotas, provider checkout ids. The single source of truth.
- `messages/{en,ar}.json` → `pricing.plans.<id>` - name, description, features, CTA (bilingual, test-enforced by `src/tests/plans-config.test.ts`).
- `src/app/[locale]/(website)/pricing/page.tsx` - renders whatever the config says; usually no edits needed.
- `src/lib/plans/get-user-plan.ts` - resolves the signed-in user's plan from `profiles.plan_id`.

## Adding or changing a plan

1. Edit `plans.config.ts` (add the id to the `PlanId` union too).
2. Add `pricing.plans.<id>` copy to BOTH message files.
3. `pnpm verify` - the plans test fails if copy is missing in either locale.

## Gating features by plan

```ts
const plan = await getUserPlan();
if (plan.quotas.projects <= currentCount) {
  // show upgrade prompt - never a dead end
}
```

Quotas in the config are placeholders (`projects`, `teamMembers`) - rename them to the product's real limits in one place.

## Changing a user's plan

`profiles.plan_id` is locked against self-edit (column grant). Plan changes happen server-side only - when payments land, the payment webhook (with service role) is the ONLY writer of `plan_id`. Until then, set it manually in the Supabase dashboard for testing.

## Payments (roadmap)

No provider is wired yet by design. When adding one: merchant-of-record (Polar/Paddle) first for global coverage, MENA gateways (Moyasar - supports mada, Paymob) after. Put checkout ids in `providerIds`, fulfillment in a webhook route under `src/app/api/webhooks/<provider>/`, verify signatures, and write `plan_id` idempotently.
