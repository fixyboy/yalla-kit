---
description: Pre-launch verification - full build, both locales, env completeness
---

Run the full pre-launch check and report a GO / NO-GO verdict:

1. `pnpm verify:full` - lint, typecheck, tests, production build. All must pass.
2. Compare `.env.example` against the code: every env var the code reads must be documented in `.env.example`, and flag any that are missing from `.env.local` (do NOT print secret values).
3. Start the production server (`pnpm start`) and check: `/ar` renders with `dir="rtl"` and Arabic content, `/en` renders with `dir="ltr"`, `/{locale}/app` redirects to sign-in when logged out (or shows the setup notice if Supabase isn't configured), and `/api/health` returns `ok: true` (with `db: "reachable"` once Supabase is configured and migration 0004 has run). Remind the user to enable the keep-alive ping after deploy (docs/deployment.md) so the free Supabase project never pauses.
4. SEO: `/sitemap.xml` and `/robots.txt` respond and list the right URLs (sitemap covers every public route in both locales with hreflang alternates; robots blocks `/{locale}/app`). Page `<head>` has localized title/description and hreflang links on `/ar` and `/en`.
5. Legal: `/privacy` and `/terms` render in both locales, and the footer links to them. Remind the user in plain words: the shipped text is a template, they must read it and adapt it to their product (ideally with a lawyer) before going public.
6. If the user asked for the WhatsApp button: `appConfig.contact.whatsapp` is set and the floating button opens the right wa.me link. If Google sign-in was configured: the button shows and completes a sign-in.
7. Grep for leftover TODO/FIXME/console.log in `src/` and list them.
7b. 404: open a nonsense URL in both locales (e.g. `/ar/does-not-exist`) and confirm the branded bilingual not-found page renders, not the bare Next.js default.
8. Summarize: what passed, what failed, and the exact remaining steps before launch (including any human-in-the-loop items from docs/human-setup-checklist.md, and point them to docs/deployment.md for going live; it covers the Hostinger gotchas). Close with the post-launch reminder: docs/post-launch-checklist.md lists what to set up once the product is live (error monitoring, database backups, analytics), with the right moment for each.
