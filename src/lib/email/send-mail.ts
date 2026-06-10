import nodemailer from "nodemailer";
import { z } from "zod";
import { appConfig } from "@/config/app.config";

/**
 * Transactional email over SMTP. Works with any SMTP provider - the
 * defaults in .env.example are for Hostinger (smtp.hostinger.com:465),
 * but Resend, SES, or Gmail Workspace work the same way.
 *
 * From-address policy (deliverability):
 * - MAIL_FROM is optional. When unset, emails are sent from the
 *   authenticated mailbox (SMTP_USER) with the app name as display name  - 
 *   always SPF/DKIM-aligned, so mail lands in inboxes, not spam.
 * - When MAIL_FROM is set on a different domain than SMTP_USER, we warn:
 *   misaligned From domains are the #1 cause of spam-foldered mail.
 *
 * Note: Supabase sends its own auth emails (magic links). Point its SMTP
 * settings (Authentication → Emails → SMTP) at the SAME mailbox so auth
 * mail also comes from your domain. Until then Supabase falls back to its
 * shared domain - fine for development, configure before launch.
 */

const smtpEnvSchema = z.object({
  host: z.string().min(1, "SMTP_HOST is required (e.g. smtp.hostinger.com)"),
  port: z.coerce.number().int().positive("SMTP_PORT must be a number (465 for SSL)"),
  user: z
    .string()
    .email("SMTP_USER must be the full mailbox address (e.g. hello@yourdomain.com)"),
  pass: z.string().min(1, "SMTP_PASS is required"),
  /** Optional - falls back to "<App Name> <SMTP_USER>". */
  from: z.string().min(1).optional(),
});

function readSmtpEnv() {
  return smtpEnvSchema.safeParse({
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT,
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
    from: process.env.MAIL_FROM || undefined,
  });
}

export function hasSmtpEnv(): boolean {
  return readSmtpEnv().success;
}

/** Extracts the domain from "Name <addr@domain>" or a bare address. */
export function emailDomain(address: string): string | null {
  const angled = address.match(/<([^>]+)>/);
  const addr = (angled ? angled[1] : address).trim();
  const at = addr.lastIndexOf("@");
  return at === -1 ? null : addr.slice(at + 1).toLowerCase();
}

/**
 * Resolves the From header. Fallback: the authenticated mailbox with the
 * app name as display name - guaranteed domain-aligned.
 */
export function resolveMailFrom(input: {
  user: string;
  from?: string;
  appName?: string;
}): { from: string; aligned: boolean } {
  const appName = input.appName ?? appConfig.name;
  if (!input.from) {
    return { from: `${appName} <${input.user}>`, aligned: true };
  }
  const fromDomain = emailDomain(input.from);
  const userDomain = emailDomain(input.user);
  return {
    from: input.from,
    aligned: fromDomain !== null && fromDomain === userDomain,
  };
}

export interface SendMailOptions {
  to: string;
  subject: string;
  html: string;
  /** Plain-text fallback. Strongly recommended for deliverability. */
  text?: string;
  replyTo?: string;
}

export async function sendMail(options: SendMailOptions): Promise<void> {
  const parsed = readSmtpEnv();

  if (!parsed.success) {
    if (process.env.NODE_ENV !== "production") {
      // Dev fallback: never silently swallow mail. Log it loudly instead.
      console.warn(
        "[sendMail] SMTP is not configured - printing email to console instead.\n" +
          `  To: ${options.to}\n  Subject: ${options.subject}\n` +
          "  Configure SMTP_* vars in .env.local to send for real " +
          "(see .env.example and docs/human-setup-checklist.md).",
      );
      return;
    }
    const issues = parsed.error.issues.map((i) => `  - ${i.message}`).join("\n");
    throw new Error(`SMTP is not configured:\n${issues}`);
  }

  const { host, port, user, pass } = parsed.data;
  const { from, aligned } = resolveMailFrom({
    user,
    from: parsed.data.from,
  });

  if (!aligned) {
    console.warn(
      `[sendMail] MAIL_FROM (${from}) is on a different domain than ` +
        `SMTP_USER (${user}). Misaligned From domains usually fail ` +
        "SPF/DKIM and land in spam. Use a MAIL_FROM on the same domain, " +
        "or unset MAIL_FROM to send from the authenticated mailbox.",
    );
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465, // SSL for 465, STARTTLS otherwise
    auth: { user, pass },
  });

  await transporter.sendMail({
    from,
    to: options.to,
    subject: options.subject,
    html: options.html,
    text: options.text,
    replyTo: options.replyTo,
  });
}
