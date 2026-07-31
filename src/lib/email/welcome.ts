import type { Locale } from "@/config/app.config";
import { sendMail } from "@/lib/email/send-mail";
import { renderWelcomeEmail } from "@/lib/email/templates";

/**
 * One-time bilingual welcome email, sent on a user's first sign-in (the
 * auth callback checks profiles.welcomed_at). Copy lives in messages under
 * `emails.welcome.*` so the parity test covers it; the direction and
 * alignment follow the user's locale (RTL for Arabic).
 *
 * Fire-and-forget by design: call it WITHOUT await via `void`; it never
 * throws, so a mail outage can never break a sign-in. In dev without SMTP,
 * sendMail prints the email to the console instead.
 */
export async function sendWelcomeEmail(options: {
  to: string;
  locale: Locale;
}): Promise<void> {
  try {
    const email = await renderWelcomeEmail(options.locale);
    await sendMail({ to: options.to, ...email });
  } catch (error) {
    console.error("[sendWelcomeEmail] failed to send:", error);
  }
}
