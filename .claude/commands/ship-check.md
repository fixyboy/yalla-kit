---
description: Pre-launch verification - full build, both locales, env completeness
---

Run the full pre-launch check and report a GO / NO-GO verdict:

1. `pnpm verify:full` - lint, typecheck, tests, production build. All must pass.
2. Compare `.env.example` against the code: every env var the code reads must be documented in `.env.example`, and flag any that are missing from `.env.local` (do NOT print secret values).
3. Start the production server (`pnpm start`) and check: `/ar` renders with `dir="rtl"` and Arabic content, `/en` renders with `dir="ltr"`, `/{locale}/app` redirects to sign-in when logged out (or shows the setup notice if Supabase isn't configured).
4. Grep for leftover TODO/FIXME/console.log in `src/` and list them.
5. Summarize: what passed, what failed, and the exact remaining steps before launch (including any human-in-the-loop items from docs/human-setup-checklist.md).
