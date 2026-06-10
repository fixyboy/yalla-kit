---
name: i18n-content
description: Add or modify user-facing text, translations, and localized pages. Use whenever adding UI strings, creating new pages, or anything involving messages/en.json and messages/ar.json.
---

# i18n Content

All user-facing strings live in `messages/en.json` and `messages/ar.json` - never hardcoded in components.

## Rules

1. **Both locales in the same edit.** Add the key to `en.json` AND `ar.json` together. The parity test (`src/tests/messages-parity.test.ts`) fails the build otherwise.
2. **Real Arabic.** Write natural, native-sounding Modern Standard Arabic - not transliteration, not machine-literal translation. Keep brand names and technical terms (Next.js, Supabase) in Latin script.
3. **Nested keys by feature**: `home.heroTitle`, `auth.emailLabel`, `app.welcome`. New feature → new top-level namespace.
4. **Interpolation** uses ICU syntax: `"signedInAs": "Signed in as {email}"` → `t("signedInAs", { email })`.

## Using strings

- Server components: `const t = await getTranslations("namespace")` from `next-intl/server`
- Client components: `const t = useTranslations("namespace")` from `next-intl`
- Navigation: import `Link`, `redirect`, `usePathname`, `useRouter` from `@/i18n/navigation` - NEVER from `next/link`/`next/navigation`

## New localized pages

Place under `src/app/[locale]/...` in the right route group:
- `(website)/` - public marketing
- `(auth)/` - sign-in flows
- `(app)/app/` - protected product pages (proxy guards them automatically)

## Verify

`pnpm verify` must pass. Then check BOTH `/ar` (RTL) and `/en` in the browser.
