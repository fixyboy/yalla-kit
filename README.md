# Yalla Kit 🚀

An **agent-first, Arabic-first SaaS boilerplate** - Next.js 16 + Supabase + next-intl, RTL-first from the first commit, designed to be built on by AI agents (Claude Code) with a verification harness that keeps them honest.

## Features

- 🌍 **Bilingual out of the box** - Arabic (RTL) + English with next-intl, locale-prefixed routes (`/ar`, `/en`), one font stack covering both scripts
- 🔐 **Supabase auth** - magic-link sign-in, session refresh in the Next 16 proxy, protected `/app` routes
- 🧩 **shadcn/ui with RTL preset** - Radix-based components generated with logical properties, `Direction.Provider` wired so popovers/dropdowns flip correctly; add more with one command
- 📧 **SMTP email** - `sendMail()` ready for Hostinger (or any SMTP), bilingual/RTL email guidance, console fallback in dev
- 💳 **Plans & pricing** - typed plans config, bilingual pricing page, per-user plan via `profiles` (auto-created on signup, RLS-locked against self-upgrade), quota helpers ready for gating
- 📋 **Waitlist + contact** - Supabase-backed forms with insert-only RLS and Zod-validated API routes
- 🤖 **Agent-first** - `AGENTS.md` runbook, 6 Claude Code skills, 5 slash commands - including **`/yalla`**: a one-shot guided launch that interviews you, brands the app, walks you through Supabase, and ships it
- 🗄️ **SQL migrations with RLS** - numbered files in `supabase/migrations/`, every table locked down by default
- ✅ **Verification harness** - `pnpm verify` (lint + typecheck + tests), including a translation-parity test and an ESLint rule that bans RTL-breaking CSS classes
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
| `pnpm build` / `pnpm start` | Production build / serve |

## Structure

```
src/
├── config/app.config.ts     # app identity + locales (edit this to rebrand)
├── lib/
│   ├── env.ts               # Zod-validated environment access
│   └── supabase/            # browser / server / proxy clients
├── i18n/                    # next-intl routing + request config
├── proxy.ts                 # locale resolution + session refresh + route guard
├── app/
│   ├── [locale]/
│   │   ├── (website)/       # public marketing pages
│   │   ├── (auth)/sign-in/  # magic-link sign-in
│   │   └── (app)/app/       # protected product pages
│   └── auth/callback/       # Supabase code exchange
└── tests/                   # config + translation-parity tests
messages/{ar,en}.json        # ALL user-facing strings
docs/human-setup-checklist.md # steps that need a human (Supabase keys, etc.)
AGENTS.md                    # the contract for AI agents working here
```

## Working with AI agents

This kit assumes an agent (e.g. Claude Code) does the building. `AGENTS.md` tells it the rules; `pnpm verify` tells it the truth. The two non-negotiables it enforces:

1. Every string exists in **both** `messages/ar.json` and `messages/en.json` (test-enforced)
2. Only **RTL-safe** Tailwind classes (lint-enforced)

## Roadmap

- [ ] Payments: merchant-of-record (Polar/Paddle) + MENA gateways (Moyasar - mada support, Paymob) behind one adapter; webhooks write `profiles.plan_id`
- [ ] Bilingual RTL email templates (welcome, receipts)
- [ ] Super-admin panel (users, waitlist export, contact inbox)
- [ ] Blog/docs (MDX, bilingual)
- [ ] File uploads (Supabase Storage)

## License

Yalla Kit is commercial software. See [LICENSE.md](./LICENSE.md): one license per developer, unlimited end products (yours or clients'), no redistribution and no derivative boilerplates.
