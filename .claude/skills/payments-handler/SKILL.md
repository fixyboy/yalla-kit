---
name: payments-handler
description: Work with the shipped Stripe + Polar billing adapter (checkout, portal, webhooks, plan changes) or add another provider (Paddle, Moyasar, Paymob, Tap). Use when the user wants to charge money, sell subscriptions, wire a new gateway, or debug billing.
---

# Payments Handler

The kit SHIPS a working billing system: a provider adapter with Stripe and
Polar implementations, signature-verified idempotent webhooks, a billing page,
and pricing CTAs that deep-link into checkout. Know the map before changing
anything, and follow the hard rules for anything new.

## What ships (the map)

| Piece | Where |
|---|---|
| Provider interface (`PaymentProvider`, `SubscriptionUpdate`) | `src/lib/payments/types.ts` |
| Stripe implementation (Checkout, portal, webhook parse) | `src/lib/payments/providers/stripe.ts` |
| Polar implementation (checkout, portal, webhook parse) | `src/lib/payments/providers/polar.ts` |
| Provider selection (`resolveCheckoutProvider`) | `src/lib/payments/index.ts` |
| Webhook application (idempotency + plan change) | `src/lib/payments/apply-subscription-update.ts` |
| Checkout / portal routes (authed) | `src/app/api/billing/{checkout,portal}/route.ts` |
| Webhook routes (signature-verified) | `src/app/api/webhooks/{stripe,polar}/route.ts` |
| Plan ↔ provider id mapping | `src/config/plans.config.ts` (`providerIds`, `findPlanByProviderId`) |
| Billing UI | `src/app/[locale]/(app)/app/billing/` |
| Tables: `subscriptions`, `webhook_events` | migrations 0006-0007 + `src/db/schema/` |
| Env readers | `src/lib/env.ts` (`hasStripeEnv`, `hasPolarEnv`, ...) |
| Setup guide for the human | `docs/human-setup-checklist.md` §6 |
| Tests (idempotency, plan mapping) | `src/tests/payments.test.ts` |

Data flow: checkout route → provider checkout URL → provider webhook →
`parseWebhook` (verify + normalize) → `applySubscriptionUpdate` (log event id,
upsert subscription, move `profiles.plan_id`). The webhook writes via Drizzle
(`getDb()`, service connection, needs `DATABASE_URL`).

## Adding a new provider (Paddle, Moyasar, Paymob, Tap...)

1. Read the provider's CURRENT official docs first (WebFetch). Never write a
   request or webhook handler from memory; payment APIs change constantly.
   - Paddle https://developer.paddle.com · Moyasar https://docs.moyasar.com ·
     Paymob https://developers.paymob.com · Tap https://developers.tap.company
2. Implement `PaymentProvider` in `src/lib/payments/providers/<name>.ts`:
   `createCheckoutUrl`, `createPortalUrl`, `parseWebhook` returning a
   `SubscriptionUpdate`. Reuse `applySubscriptionUpdate` as-is.
3. Extend: `providerIds` in `plans.config.ts`, the provider registry in
   `src/lib/payments/index.ts`, env readers in `env.ts`, `.env.example`, a
   webhook route, the `subscriptions.provider` CHECK constraint (new
   migration), and `docs/human-setup-checklist.md` §6.
4. Add tests mirroring `src/tests/payments.test.ts`.

## Hard rules

1. **Sandbox first, end to end**: checkout, webhook, plan change, cancel, all
   in test mode before live keys.
2. **Secrets follow hard rule 7**: users type keys into `.env.local`; access
   only through `src/lib/env.ts` lazy readers; server-side only.
3. **The webhook is the single source of truth.** `profiles.plan_id` changes
   ONLY from a verified webhook (or an explicit admin override in the admin
   panel). Never from the success redirect, client state, or query params.
4. **Verify signatures exactly per the official docs** on the RAW request
   body. Verification failure = error status, change nothing.
5. **Idempotent webhooks**: `webhook_events` unique (provider, event_id) is
   the guard; `applySubscriptionUpdate` already enforces it. Keep it first.
6. **Map plans through `plans.config.ts`** only; no price ids in handlers.
7. **Money amounts are integers** in the provider's minor unit. Never floats.
8. **Webhook routes are infrastructure**: outside `[locale]`, excluded from
   the proxy matcher, protected by signature verification instead.
9. **Test cards only**; never log any card number.

## Human-in-the-loop

Account creation, KYC (days, not minutes), copying keys into `.env.local`,
registering webhook URLs, and creating products/prices in the dashboard.
Product/price ids are NOT secrets; the user can paste those in chat and you
put them in `plans.config.ts`.

## Definition of done

Sandbox: test purchase upgrades the plan via webhook, cancellation downgrades
it, a replayed event changes nothing, `pnpm verify` passes. Live: keys
swapped, production webhook registered, one real purchase seen end to end.
Update `docs/build-progress.md` (milestone-tracker) as you go.
