---
name: email-handler
description: Send transactional emails (welcome, notifications) via a chosen provider. Use when a feature needs to email users or when configuring mail settings. Supports SMTP (default, any provider) and Resend's HTTP API.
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

The `sendMail` interface is identical no matter which provider is active, so
never branch on the provider in feature code; just call `sendMail`.

## Choosing a provider (EMAIL_PROVIDER)

One env var picks the transport. The kit ships no extra dependency for either.

- **`smtp` (default)**: nodemailer over `SMTP_HOST/PORT/USER/PASS`. The
  `.env.example` defaults are Hostinger, but the SAME four fields work for
  **Resend SMTP, Amazon SES, Postmark, Mailgun, or Gmail Workspace** - just
  change host/port/credentials. So "more providers" usually needs no code,
  only different SMTP values.
- **`resend`**: set `EMAIL_PROVIDER=resend` + `RESEND_API_KEY`. Sends through
  Resend's HTTP API via plain `fetch` (no SDK). Preferred on serverless hosts
  that block SMTP ports. `MAIL_FROM` is REQUIRED and must be a verified Resend
  sender.

To add a different HTTP provider (e.g. Postmark API), follow the `resend`
branch in `send-mail.ts` as the pattern: read its env, POST via fetch, throw
on a non-ok response. Keep the `sendMail` signature unchanged.

- **From address (SMTP)**: `MAIL_FROM` is optional. Unset → `"<App Name> <SMTP_USER>"`, always SPF/DKIM-aligned. Set on a different domain than `SMTP_USER` and `sendMail` warns - never do this; misaligned From = spam folder.
- **From address (Resend)**: `MAIL_FROM` is required and must be a domain you verified in Resend.
- **Dev without email configured**: `sendMail` logs the email to console instead of sending - features stay testable. In production it throws with a clear error.
- Check `hasEmailEnv()` (provider-aware) if a feature should behave differently when mail is unavailable. `hasSmtpEnv()` / `hasResendEnv()` check a specific provider.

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
