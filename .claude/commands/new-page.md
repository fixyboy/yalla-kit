---
description: Scaffold a new bilingual page (Arabic + English) in the right route group
---

Create a new localized page: $ARGUMENTS

Follow these steps exactly:

1. Decide the route group under `src/app/[locale]/`:
   - Public marketing page → `(website)/`
   - Protected product page → `(app)/app/` (the proxy guards it automatically)
2. Add ALL user-facing strings to `messages/en.json` AND `messages/ar.json` (same keys, real Arabic - see the i18n-content skill).
3. Build the page as a server component using `getTranslations`, with RTL-safe Tailwind classes only (logical properties: `ms-`/`me-`, `text-start`…) and shadcn components from `@/components/ui/`.
4. Use `Link` from `@/i18n/navigation` for any links.
5. Run `pnpm verify` - fix anything that fails.
6. Confirm in the browser at both `/ar/...` and `/en/...` and report what you built.
