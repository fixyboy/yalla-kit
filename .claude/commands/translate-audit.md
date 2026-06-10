---
description: Find hardcoded strings and move them into the message files (both locales)
---

Audit the codebase for i18n violations and fix them:

1. Search `src/` (excluding `src/components/ui/`) for hardcoded user-facing strings in JSX - text content, placeholders, aria-labels, titles, toast messages.
2. For each one found: add a properly namespaced key to `messages/en.json` AND `messages/ar.json` (natural Arabic, not literal translation), then replace the hardcoded string with `t(...)`.
3. Also check for `next/link` or `next/navigation` imports that should be `@/i18n/navigation`, and physical direction classes that slipped through.
4. Run `pnpm verify` and confirm everything passes.
5. Report what you found and fixed, file by file.
