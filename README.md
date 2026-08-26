# Yalla Kit 🚀

**The first Arabic-first AI boilerplate that takes you from idea to a live app on your own domain. For founders and idea owners, not programmers.**

Next.js 16 + Supabase + next-intl, RTL-first from the first commit, designed to be built on by AI agents (Claude Code) with a verification harness that keeps them honest.

## Features

- 🌍 **Bilingual out of the box** - Arabic (RTL) + English with next-intl, locale-prefixed routes (`/ar`, `/en`), one font stack covering both scripts
- 🔐 **Full auth suite** - magic link (featured), email + password with forgot/reset flows, Google and GitHub buttons behind config flags, optional two-factor auth (authenticator app, enforced at sign-in, admin reset for lost devices), session refresh in the Next 16 proxy, protected `/app` routes, and account settings with email change, password, linked identities, and self-service account deletion
- 💳 **Payments that work** - Stripe + Polar behind one `PaymentProvider` adapter: checkout, customer portal, signature-verified idempotent webhooks that update the user's plan, a bilingual billing page, and pricing CTAs wired to checkout. Polar is a merchant of record, so you can charge from anywhere in MENA
- 🛡️ **Admin panel** - growth and plan insights, searchable paginated lists, plan presentation, lifetime codes, audited credit changes, confirmed deletion, user management, 2FA recovery, and restricted impersonation; invisible (404) to non-admins
- 🧩 **60+ shadcn/ui components with RTL preset** - Radix-based, logical properties, `Direction.Provider` wired so popovers/dropdowns/sidebars flip correctly, plus animated extras (marquee, border-beam, shine-border, word-rotate, text-reveal...) and a dev-only gallery at `/dev/ui` to eyeball every component in both directions
- 📱 **App shell** - collapsible sidebar dashboard (RTL-mirrored), breadcrumbs, user menu with theme (light/dark/system) and language switch
- 🎭 **Brand themes** - 7 color presets (neutral, ocean, emerald, violet, sunset, rose, gold), one line in `app.config.ts` recolors the whole app in both light and dark; `/yalla` asks which one during onboarding, and `/dev/ui` previews them live
- 🗄️ **SQL migrations with RLS + typed queries** - numbered files in `supabase/migrations/` (every table locked down by default) mirrored by a Drizzle schema for type-safe server queries in webhooks and admin code; the query layer speaks Supabase's pooler by default and auto-switches to **Neon**'s serverless driver when you paste a Neon URL
- 📧 **Complete email center** - shared bilingual HTML and text templates for welcomes, plans, credits, security, and receipts, editable Supabase Auth HTML, safe webhook notifications, and a development preview studio
- 💰 **Plans, lifetime access & credits** - typed static pricing and provider ids, editable bilingual presentation, atomic lifetime-code redemption, per-type credit balances and history, idempotent purchases, and audited admin adjustments
- 📚 **Searchable bilingual docs** - nested parity-tested MDX, previous/next navigation, structured metadata, plus generated `/llms.txt` and `/llms-full.txt` exports
- 📋 **Waitlist + contact** - dedicated bilingual pages, Supabase-backed forms, insert-only RLS, Zod validation, owner notifications, admin search, CSV export, and confirmed deletion
- ✍️ **Bilingual blog** - parity-tested MDX posts with RTL typography, breadcrumbs, contents, native sharing, related posts, structured article data, and automatic sitemap entries
- 📁 **Private reusable uploads** - drag-and-drop Supabase Storage component with user-folder RLS, size and MIME validation, removal, and no public bucket exposure
- ⚙️ **Retriable background jobs** - service-only enqueue API, atomic concurrent claims, stale-worker recovery, exponential backoff, dedupe keys, and protected scheduled processing
- 💬 **Optional live chat** - Crisp activates with one public website id and runs alongside, never instead of, the WhatsApp contact button
- 🐳 **Docker ready** - hot-reloading Compose development plus a small non-root Next.js standalone production image with separate liveness and database health checks
- 🤖 **Agent-first, editor-agnostic** - one `AGENTS.md` contract that works in **Claude Code** (skills + slash commands auto-load, including **`/yalla`**: a one-shot guided launch), **Codex** (reads `AGENTS.md` natively, and every skill + workflow is invokable via `.agents/skills` - `$yalla` works there too), and **Cursor** (always-on rules pointer); a sync script + parity test keep all three surfaces from ever drifting
- ✅ **Verification harness + CI** - `pnpm verify` (lint + typecheck + tests: translation parity, webhook idempotency, RTL-class linting) runs locally and on every push/PR via GitHub Actions
- 🛡️ **Production-hardened** - shared-store rate limiting (Upstash Redis, with in-memory fallback), server-first Sentry error monitoring that ships zero client JS until you opt in, security headers on every route, and a Playwright E2E smoke suite
- 📈 **Analytics built in** - cookieless Umami/Plausible (env-gated), plus a `trackEvent()` helper for conversion tracking, and dynamic Open Graph share images
- 🎨 **Tailwind v4** - logical properties only (`ms-`, `pe-`, `text-start`), so every layout flips correctly

## Quick start

```bash
pnpm install
cp .env.example .env.local   # then follow docs/human-setup-checklist.md
pnpm dev
```

Open http://localhost:3000 - you'll land on `/ar` (Arabic, RTL) by default. The app runs without Supabase configured; auth activates once you add your project keys.

## Scripts

| Script | What it does |
|---|---|
| `pnpm dev` | Development server |
| `pnpm verify` | Lint + typecheck + tests - run before every commit |
| `pnpm verify:full` | `verify` + production build |
| `pnpm test:e2e` | Isolated Chromium checks on port 3100 |
| `pnpm build` / `pnpm start` | Production build / serve |

Container development is available with `docker compose up --build`. See
`docs/parity-features.md` for every added feature and its setup.

## Structure

```
src/
├── config/
│   ├── app.config.ts        # app identity, locales, auth flags (rebrand here)
│   └── plans.config.ts      # plans, prices, provider ids
├── lib/
│   ├── env.ts               # Zod-validated environment access
│   ├── supabase/            # browser / server / admin (service-role) clients
│   ├── payments/            # Stripe + Polar adapter, webhook application
│   └── auth/require-admin.ts# admin gate (404 for non-admins)
├── db/                      # Drizzle schema mirror + server-only connection
├── i18n/                    # next-intl routing + request config
├── proxy.ts                 # locale resolution + session refresh + route guard
├── app/
│   ├── [locale]/
│   │   ├── (website)/       # public marketing pages
│   │   ├── (auth)/          # sign-in, sign-up, forgot/reset password
│   │   ├── (app)/app/       # sidebar shell: dashboard, billing, settings, admin
│   │   └── dev/ui/          # dev-only bilingual component gallery
│   ├── api/
│   │   ├── billing/         # checkout + customer portal
│   │   └── webhooks/        # stripe + polar (verified, idempotent)
│   └── auth/callback/       # Supabase code exchange
└── tests/                   # config, translation-parity, payments tests
messages/{ar,en}.json        # ALL user-facing strings
supabase/migrations/         # numbered SQL, RLS-first (source of truth)
docs/human-setup-checklist.md # steps that need a human (keys, OAuth, Stripe...)
AGENTS.md                    # the contract for AI agents working here
```

## Working with AI agents

This kit assumes an agent does the building, and it works the same in **Claude Code**, **Codex**, and **Cursor**: `AGENTS.md` tells it the rules (Claude via `CLAUDE.md`, Codex natively, Cursor via `.cursor/rules/`); `pnpm verify` tells it the truth. The two non-negotiables it enforces:

1. Every string exists in **both** `messages/ar.json` and `messages/en.json` (test-enforced)
2. Only **RTL-safe** Tailwind classes (lint-enforced)

## Roadmap

- [x] Payments behind one adapter (Stripe + Polar shipped); webhooks write `profiles.plan_id`
- [x] Super-admin panel (users, waitlist export, contact inbox)
- [x] Full auth suite (password, reset, Google/GitHub, account deletion)
- [ ] MENA gateways behind the same adapter (Moyasar - mada support, Paymob)
- [x] Bilingual RTL welcome email (sent once on first sign-in)
- [x] File uploads (Supabase Storage): avatars plus a reusable private uploader
- [x] Bilingual blog (MDX, parity-tested slugs, RTL prose, auto-sitemapped)
- [x] Production hardening (shared-store rate limiting, CI pipeline, error monitoring)
- [x] Security headers, dynamic OG images, Playwright E2E smoke suite
- [x] Two-factor auth (TOTP) with login enforcement and admin recovery
- [x] Public docs pages (MDX, bilingual, ordered, parity-tested)
- [x] Buy-credits flow + scheduled credit expiry (protected cron)
- [x] Admin impersonation (audited, restricted, one-click return)
- [x] Neon as a drop-in option for the typed query layer
- [x] Complete bilingual email templates (Auth, receipts, plan, credit, and security flows)
- [ ] Teams / organizations (multi-user B2B)

## License

MIT. See [LICENSE.md](./LICENSE.md). Use it for anything, commercial work included, with no seat limit and no restriction on redistribution. Keep the copyright notice and the rest is yours.
