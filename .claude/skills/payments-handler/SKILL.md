---
name: payments-handler
description: Connect a payment provider (Polar, Paddle, Lemon Squeezy, Moyasar, Paymob, Tap, or any other) so users can pay for plans. Use when the user wants to charge money, sell subscriptions, or wire checkout and webhooks. This skill is rules, not code; the kit ships no provider integration on purpose.
---

# Payments Handler

Payments are the one place where a plausible guess can cost the user real money or
get their merchant account banned. This kit deliberately ships NO provider code.
You build the integration when asked, under the rules below, and the rules are not
optional.

## Rule zero: read the official docs, assume nothing

Before writing ANY payment code, fetch and read the provider's current official
documentation (WebFetch/WebSearch) for every endpoint, field name, webhook event
name, and signature scheme you are about to use. Your training data about payment
APIs is stale by default: these providers rename fields, change signature schemes,
and version their APIs constantly.

- Never write a request or webhook handler from memory.
- Never copy an integration from another provider and rename things.
- If the docs are ambiguous or you cannot fetch them, STOP and tell the user
  exactly which page you need them to open and read back (a docs URL is not a
  secret).

Official docs entry points (verify they are still current before relying on them):

| Provider | Type | Docs |
|---|---|---|
| Polar | Merchant of record (global) | https://docs.polar.sh |
| Paddle | Merchant of record (global) | https://developer.paddle.com |
| Lemon Squeezy | Merchant of record (global) | https://docs.lemonsqueezy.com |
| Moyasar | Gateway (Saudi: mada, Apple Pay) | https://docs.moyasar.com |
| Paymob | Gateway (Egypt, Gulf) | https://developers.paymob.com |
| Tap | Gateway (Gulf: KNET, mada, Benefit) | https://developers.tap.company |

Merchant-of-record providers handle VAT/tax and invoices for you; gateways pay out
locally and support regional methods. If the user has not chosen, lay out that
trade-off in one short paragraph and let THEM pick. Do not pick for them.

## Hard rules

1. **Sandbox first, end to end.** Build and test the whole flow in the provider's
   test/sandbox mode: checkout, webhook, plan change, and (where supported) refund.
   Only after the user has seen it work do you switch to live keys.
2. **Secrets follow hard rule 7.** API keys and webhook secrets go into `.env.local`
   typed by the user, accessed only through `src/lib/env.ts` (add a lazy validated
   reader like the Supabase one), server-side only. Publishable/public keys are the
   ONLY thing that may be `NEXT_PUBLIC_`.
3. **The webhook is the single source of truth.** `profiles.plan_id` changes ONLY
   from a verified webhook event. Never upgrade a plan from the success-redirect
   URL, client state, or a query param; users can fake all of those.
4. **Verify webhook signatures exactly as the official docs say.** Raw request
   body, the provider's own header name, their algorithm and encoding. If signature
   verification fails, return an error status and change nothing. No signature
   check, no integration.
5. **Idempotent webhooks.** Providers retry. Record processed event ids (a small
   `payment_events` table with a unique constraint is enough) and skip duplicates
   so a retry can never double-apply.
6. **Map plans through `src/config/plans.config.ts`.** Put the provider's
   price/product ids into `providerIds` for each plan; the webhook handler resolves
   the plan from there. No price ids scattered in route handlers.
7. **Downgrades and failures matter.** Handle at minimum: checkout completed,
   subscription cancelled/expired (back to the free plan), and payment failed.
   Ask the user what grace period they want before downgrading.
8. **Money amounts are integers** in the provider's minor unit (halalas, piastres,
   cents) unless the official docs explicitly say otherwise. Never floats.
9. **Webhook routes are infrastructure**: they live outside `[locale]`
   (e.g. `src/app/api/webhooks/<provider>/route.ts`) and are excluded from auth
   protection but protected by signature verification.
10. **Test with the provider's test cards/tools only.** Never ask the user for a
    real card number; never put any card number, even a test one the docs publish,
    into logs.

## Human-in-the-loop steps (tell the user, one step per message)

Account creation, business/KYC approval (gateways require it; expect days, not
minutes), copying API keys into `.env.local` themselves, and registering the
webhook URL in the provider dashboard. For local webhook testing, the provider's
CLI/tunnel (or their dashboard's "send test event") per their docs.

## Definition of done

Sandbox: a test purchase upgrades the plan via the webhook, a test cancellation
downgrades it, a replayed webhook event changes nothing, `pnpm verify` passes.
Live: keys swapped, production webhook registered, and the user has made one real
small purchase and seen the upgrade (refund it afterwards if they want). Update
`docs/build-progress.md` (milestone-tracker) as you go.
