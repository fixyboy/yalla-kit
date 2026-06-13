# Yalla Kit - Agent Runbook

An agent-first, Arabic-first SaaS boilerplate: Next.js 16 (App Router) + Supabase + next-intl + Tailwind v4. This file is the contract for any AI agent working in this repo.

<!-- BEGIN:nextjs-agent-rules -->
## ⚠️ This is NOT the Next.js you know

This version has breaking changes - APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

Key differences already applied in this repo:

- `src/proxy.ts` replaces `middleware.ts` (the exported function is named `proxy`).
- `params` in layouts/pages is a **Promise** - always `await params`.

## ⚠️ Tooling config dialects change between major versions

The same applies to build tooling: pnpm 10 vs 11 is a live example (the `pnpm` field in `package.json` is dead in v11, `ignoredBuiltDependencies` became `allowBuilds`, `strictDepBuilds` defaults on, env overrides moved from `npm_config_*` to `pnpm_config_*`). When debugging a build or deploy failure, FIRST identify the actual tool version running in that environment (error messages usually reveal it), THEN verify setting names against the live docs (for pnpm: https://pnpm.io/settings) instead of trusting remembered syntax. See `docs/deployment.md` and `pnpm-workspace.yaml` for how this repo handles it.

## Commands

| Command | Purpose |
|---|---|
| `pnpm dev` | Dev server at http://localhost:3000 |
| `pnpm verify` | Lint + typecheck + tests. **Run after every change. Never finish a task with `verify` failing.** |
| `pnpm verify:full` | `verify` + production build (run before commits that touch config/routing) |
| `pnpm test` | Vitest only |

## Architecture

- `src/config/app.config.ts` - single source of truth for app name, locales, RTL list. Brand/locale changes happen HERE, never inline.
- `src/lib/env.ts` - all env access goes through this (Zod-validated, lazy, helpful errors). Never read `process.env` directly elsewhere.
- `src/i18n/` - next-intl routing/request config. Import `Link`, `redirect`, `usePathname`, `useRouter` from `@/i18n/navigation`, NEVER from `next/link` / `next/navigation`.
- `src/lib/supabase/` - `client.ts` (browser), `server.ts` (RSC/route handlers), `proxy-session.ts` (session refresh + route guard).
- `src/proxy.ts` - i18n locale resolution → Supabase session refresh → `/{locale}/app` protection.
- `src/app/[locale]/(website)/` - public marketing pages. `(auth)/` - sign-in. `(app)/app/` - protected product pages.
- `src/components/ui/` - shadcn/ui components, generated with the RTL preset. Add more via `pnpm dlx shadcn@latest add <name> -y` (or the `/add-ui` command). Radix direction is wired in `src/components/providers.tsx`. Also holds the animated components (`marquee`, `infinite-slider`, `text-effect`, `animated-group`, `border-beam`); the horizontal ones auto-mirror under RTL.
- `src/components/sections/` - prebuilt bilingual marketing sections (hero, logo cloud, features, how-it-works, with/without, testimonials, pricing with monthly/annual toggle, FAQ, CTA, footer). Catalog and rebranding rules in the `landing-sections` skill; the landing page composes them.
- `src/lib/email/send-mail.ts` - transactional email with a provider switch (`EMAIL_PROVIDER`): SMTP via nodemailer (default, any SMTP host) or Resend's HTTP API (no SDK, just fetch). Same `sendMail` interface either way. Logs to console in dev when unconfigured; throws in prod. See the `email-handler` skill.
- `src/lib/email/notify-owner.ts` - emails the owner on waitlist signups and contact messages (fire-and-forget via `void`, never breaks the request; recipient = `OWNER_NOTIFICATIONS_EMAIL` or `SMTP_USER`).
- Founder dashboard: `(app)/app/page.tsx` shows waitlist/message counts and latest messages to admins (`profiles.is_admin`, migration 0005; the owner promotes themselves via SQL Editor, checklist §2.4). The founder IS the admin; do not build a separate admin panel for this.
- `src/components/analytics.tsx` - optional cookieless analytics via env vars (recommend Umami: free tier; Plausible supported); renders nothing when unset. Setup in checklist §7.
- `docs/when-things-break.md` - founder-facing failure guide (what to paste to the agent). Point users to it when handing off a finished project.
- `docs/post-launch-checklist.md` - operations checklist for live products (error monitoring, database backups, what ships vs what to add later). Walk it with the user when they mention real users, real money, or ask "is this production-ready?".
- `src/app/[locale]/not-found.tsx` + `[...rest]/page.tsx` - bilingual 404 for unknown URLs.
- `src/config/plans.config.ts` - subscription tiers, prices, quotas, provider ids. Bilingual copy lives in `messages/*` under `pricing.plans.<id>` (test-enforced).
- `src/lib/plans/get-user-plan.ts` - resolves a user's plan from `profiles.plan_id`.
- `supabase/migrations/*.sql` - numbered, append-only schema with RLS. Applied by the human via SQL Editor (see db-handler skill).
- `src/app/api/{waitlist,contact}/route.ts` - public insert endpoints, Zod-validated (`src/lib/validations.ts`), per-IP rate limited via `src/lib/rate-limit.ts` (in-memory, single instance; move to a shared store like Upstash if you scale out, or add Turnstile for stronger spam protection).
- `src/app/api/health/route.ts` - health check + Supabase keep-alive (reads the `keepalive` table so scheduled pings defeat the free-tier 7 day pause; workflow in `.github/workflows/keepalive.yml`, docs in `docs/deployment.md`).
- `src/app/[locale]/(website)/{privacy,terms}/` - legal pages rendered by `src/components/legal-page.tsx` from `legal.*` in messages. TEMPLATE text: the user must review it before launch (ship-check reminds them).
- `src/app/{sitemap,robots}.ts` - localized sitemap with hreflang alternates + robots (blocks `/app`). Add new public routes to `sitemap.ts`. Per-locale metadata lives in `src/app/[locale]/layout.tsx` (`meta.*` in messages).
- `src/components/whatsapp-float.tsx` - floating WhatsApp button, shown only when `appConfig.contact.whatsapp` is set (offered during /yalla).
- `src/app/[locale]/(app)/app/settings/` - account settings (email, plan, language, sign out).
- Google sign-in: button gated by `appConfig.auth.googleEnabled`; setup steps in `docs/human-setup-checklist.md` §5.
- `messages/{en,ar}.json` - ALL user-facing strings. Hardcoded UI strings are a bug.

## Skills & commands

Skills in `.claude/skills/` auto-load by topic: `i18n-content`, `rtl-ui`, `supabase-handler`, `db-handler`, `plans-handler`, `email-handler`, `milestone-tracker` (visual build progress page for the user), `landing-sections` (marketing section catalog and rebranding), `payments-handler` (strict rules for connecting any payment provider: official docs only, sandbox first, webhook-verified plan changes). Also vendored: the OFFICIAL Supabase skills `supabase` (auth, SSR, RLS, migrations, all Supabase products) and `supabase-postgres-best-practices` (Postgres performance reference). Prefer them for Supabase API specifics; `supabase-handler` and `db-handler` stay authoritative for where things live in THIS repo. Slash commands in `.claude/commands/`: `/yalla` (one-shot guided launch), `/new-page`, `/add-ui`, `/translate-audit`, `/ship-check`. Prefer these workflows over improvising.

## Hard rules

1. **RTL-safe classes only.** Use `ms-`/`me-`, `ps-`/`pe-`, `start-`/`end-`, `text-start`/`text-end`, `rounded-s-`/`rounded-e-`, `border-s-`/`border-e-`. ESLint enforces this (`no-restricted-syntax`); do not disable the rule - fix the class.
2. **Every string in both locales.** When you add a message key to `en.json`, add it to `ar.json` in the same edit. The parity test in `src/tests/messages-parity.test.ts` fails otherwise. Write real Arabic, not transliteration.
3. **New user-facing pages live under `src/app/[locale]/...`** so they get both languages. Only non-localized infrastructure (auth callback, API routes, webhooks) lives outside `[locale]`.
4. **Protected pages** go in `(app)/app/` - the proxy guards them automatically.
5. **Stay green between steps.** Run `pnpm verify` after every step of a multi-step task, not only at the end; never start the next step (or mark a milestone done) on a failing build. A task is complete only when `pnpm verify` passes and, if behavior changed, you confirmed it in the browser (`pnpm dev`, check both `/ar` and `/en`).
6. **No em or en dashes, ever.** Not in code, comments, docs, commit messages, or UI copy in any language. Use a comma, colon, period, parentheses, or a plain hyphen. Enforced by `src/tests/no-em-dash.test.ts`.
7. **Secrets never transit the chat, in either direction.** Never ask the user to paste keys, tokens, or passwords into the conversation, and never echo values from `.env.local` back. The user types secrets into `.env.local` themselves (open the file for them and tell them which value goes on which line); you confirm by running the app, not by reading values.
8. **Multi-phase builds get a milestone checklist.** Use the `milestone-tracker` skill: create `docs/build-progress.md` at kickoff, check items off the moment each milestone truly finishes, and show the updated checklist to the user every time. After each milestone, offer the user a review: check the new code for bugs and confirm the behavior matches what they asked for, and fix anything found before the next milestone starts.

## Human-in-the-loop

Some steps need a human with a browser (account creation, dashboards, DNS). When you hit one, STOP and give the user a precise checklist of what to do. If a step produces a secret, the user puts it into `.env.local` themselves (hard rule 7); they only confirm "done" in the chat. The standing list is in `docs/human-setup-checklist.md`.

## Adding a feature - checklist

1. Add strings to `messages/en.json` AND `messages/ar.json`.
2. Build the page/component under `src/app/[locale]/...` with logical (RTL-safe) classes.
3. New config? Extend `app.config.ts` (typed) or `.env.example` + `src/lib/env.ts`.
4. Add/extend a test if logic is involved.
5. `pnpm verify`, then check both locales in the browser.
