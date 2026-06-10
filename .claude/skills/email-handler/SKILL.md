---
name: email-handler
description: Send transactional emails (welcome, receipts, notifications) via SMTP. Use when a feature needs to email users or when configuring mail settings.
---

# Email Handler

## Sending

```ts
import { sendMail } from "@/lib/email/send-mail";

await sendMail({
  to: user.email,
  subject: "...",
  html: "<p>...</p>",
  text: "...", // plain-text fallback - always include it
});
```

- SMTP config comes from `SMTP_HOST/PORT/USER/PASS` (`.env.example` has Hostinger defaults: `smtp.hostinger.com:465`).
- **From address**: `MAIL_FROM` is optional. Unset → emails go out as `"<App Name> <SMTP_USER>"`, which is always SPF/DKIM-aligned. If set on a different domain than `SMTP_USER`, `sendMail` warns - never do this; misaligned From = spam folder.
- **Dev without SMTP configured**: `sendMail` logs the email to console instead of sending - features stay testable. In production it throws with a clear error.
- Check `hasSmtpEnv()` if a feature should behave differently when mail is unavailable.

## Bilingual + RTL emails

Emails follow the same i18n rules as pages:
- Subject and body strings come from `messages/{en,ar}.json` (use `getTranslations` with the user's locale)
- Arabic HTML emails need `dir="rtl"` on the root element and an Arabic-capable font stack (`Tahoma, Arial` are safe in email clients)
- Always send to the user's preferred locale - pass it explicitly, don't guess

## Two email systems - don't confuse them

1. **Supabase auth emails** (magic links, password resets): configured in the Supabase dashboard (Authentication → Emails → SMTP Settings). Use the SAME Hostinger SMTP credentials there.
2. **App emails** (this module): everything your product sends.

## Human-in-the-loop

Creating the mailbox and getting SMTP credentials is a dashboard task - see `docs/human-setup-checklist.md` § Email.
