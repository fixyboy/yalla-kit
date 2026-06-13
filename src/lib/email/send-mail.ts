import nodemailer from "nodemailer";
import { z } from "zod";
import { appConfig } from "@/config/app.config";

/**
 * Transactional email with a choice of provider, selected by EMAIL_PROVIDER:
 *
 *   - "smtp" (default): nodemailer over any SMTP server. The .env.example
 *     defaults are Hostinger (smtp.hostinger.com:465), but the SAME path
 *     works for Resend SMTP, Amazon SES, Postmark, Mailgun, Gmail Workspace,
 *     etc. - just change the host/port/credentials. SMTP needs no extra
 *     dependency and is the safest default.
 *   - "resend": Resend's HTTP API (https://resend.com). No SMTP ports, which
 *     some serverless hosts block, so it is the more reliable option there.
 *     Uses plain fetch, so it adds no dependency either.
 *
 * The public interface (sendMail) is identical regardless of provider, so
 * callers never care which one is active.
 *
 * From-address policy (deliverability):
 * - SMTP: MAIL_FROM is optional; unset means "<App Name> <SMTP_USER>", always
 *   SPF/DKIM-aligned. A MAIL_FROM on a different domain than SMTP_USER warns.
 * - Resend: MAIL_FROM is REQUIRED and must be a verified Resend sender/domain.
 *
 * Note: Supabase sends its OWN auth emails (magic links) configured in the
 * Supabase dashboard (Authentication -> Emails -> SMTP). Point those at the
 * same mailbox/domain so auth mail is aligned too.
 */

export type EmailProvider = "smtp" | "resend";

/** Active provider. Anything other than "resend" means SMTP (the default). */
export function emailProvider(): EmailProvider {
  return process.env.EMAIL_PROVIDER?.toLowerCase() === "resend"
    ? "resend"
    : "smtp";
}

// ── SMTP ─────────────────────────────────────────────────────────────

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

// ── Resend (HTTP API, no dependency) ─────────────────────────────────

const resendEnvSchema = z.object({
  apiKey: z.string().min(1, "RESEND_API_KEY is required when EMAIL_PROVIDER=resend"),
  from: z
    .string()
    .min(1, 'MAIL_FROM is required for Resend (e.g. "Your App <hi@yourdomain.com>") and must be a verified Resend sender'),
});

function readResendEnv() {
  return resendEnvSchema.safeParse({
    apiKey: process.env.RESEND_API_KEY,
    from: process.env.MAIL_FROM || undefined,
  });
}

export function hasResendEnv(): boolean {
  return readResendEnv().success;
}

// ── Shared helpers ───────────────────────────────────────────────────

/** True when the ACTIVE provider has everything it needs to send. */
export function hasEmailEnv(): boolean {
  return emailProvider() === "resend" ? hasResendEnv() : hasSmtpEnv();
}

/** Extracts the domain from "Name <addr@domain>" or a bare address. */
export function emailDomain(address: string): string | null {
  const angled = address.match(/<([^>]+)>/);
  const addr = (angled ? angled[1] : address).trim();
  const at = addr.lastIndexOf("@");
  return at === -1 ? null : addr.slice(at + 1).toLowerCase();
}

/** Extracts the bare address from "Name <addr@domain>" or a bare address. */
export function emailAddress(input: string): string | null {
  const angled = input.match(/<([^>]+)>/);
  const addr = (angled ? angled[1] : input).trim();
  return addr.includes("@") ? addr : null;
}

/**
 * The default sender address for the active provider, used as the fallback
 * recipient for owner notifications. SMTP -> SMTP_USER; Resend -> the
 * address inside MAIL_FROM.
 */
export function senderAddress(): string | null {
  if (emailProvider() === "resend") {
    return process.env.MAIL_FROM ? emailAddress(process.env.MAIL_FROM) : null;
  }
  return process.env.SMTP_USER || null;
}

/**
 * Resolves the From header for SMTP. Fallback: the authenticated mailbox
 * with the app name as display name - guaranteed domain-aligned.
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

/**
 * Dev convenience: when the active provider is not configured, log the email
 * instead of failing (so features stay testable). In production, throw with
 * an actionable message. Returns true when it handled the unconfigured case.
 */
function handleUnconfigured(
  label: string,
  issues: string,
  options: SendMailOptions,
): boolean {
  if (process.env.NODE_ENV !== "production") {
    console.warn(
      `[sendMail] ${label} is not configured - printing email to console instead.\n` +
        `  To: ${options.to}\n  Subject: ${options.subject}\n` +
        "  Configure it in .env.local (see .env.example and " +
        "docs/human-setup-checklist.md).",
    );
    return true;
  }
  throw new Error(`${label} is not configured:\n${issues}`);
}

async function sendViaResend(
  options: SendMailOptions,
  apiKey: string,
  from: string,
): Promise<void> {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [options.to],
      subject: options.subject,
      html: options.html,
      text: options.text,
      reply_to: options.replyTo,
    }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Resend API error ${response.status}: ${detail}`);
  }
}

async function sendViaSmtp(options: SendMailOptions): Promise<void> {
  const { host, port, user, pass, from: rawFrom } = readSmtpEnv().data!;
  const { from, aligned } = resolveMailFrom({ user, from: rawFrom });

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

export async function sendMail(options: SendMailOptions): Promise<void> {
  if (emailProvider() === "resend") {
    const parsed = readResendEnv();
    if (!parsed.success) {
      const issues = parsed.error.issues.map((i) => `  - ${i.message}`).join("\n");
      if (handleUnconfigured("Resend", issues, options)) return;
    }
    await sendViaResend(options, parsed.data!.apiKey, parsed.data!.from);
    return;
  }

  const parsed = readSmtpEnv();
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `  - ${i.message}`).join("\n");
    if (handleUnconfigured("SMTP", issues, options)) return;
  }
  await sendViaSmtp(options);
}
