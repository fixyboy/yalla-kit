import { sendMail } from "@/lib/email/send-mail";

/**
 * Emails the site owner when the product has news for them (a waitlist
 * signup, a contact message). The recipient is OWNER_NOTIFICATIONS_EMAIL,
 * falling back to SMTP_USER (the owner usually owns that mailbox).
 *
 * Fire-and-forget by design: call it WITHOUT await from request handlers
 * via `void notifyOwner(...)`; it never throws, so a mail outage can never
 * break a signup or a contact submission. In dev without SMTP, sendMail
 * prints the email to the console instead.
 */

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export async function notifyOwner(options: {
  subject: string;
  /** Label/value pairs of user-submitted content. Escaped for the HTML part. */
  lines: [label: string, value: string][];
  replyTo?: string;
}): Promise<void> {
  const to =
    process.env.OWNER_NOTIFICATIONS_EMAIL || process.env.SMTP_USER || "";
  if (!to) return;

  const text = options.lines
    .map(([label, value]) => `${label}: ${value}`)
    .join("\n");
  const html = options.lines
    .map(
      ([label, value]) =>
        `<p><strong>${escapeHtml(label)}:</strong> ${escapeHtml(value).replaceAll("\n", "<br>")}</p>`
    )
    .join("");

  try {
    await sendMail({
      to,
      subject: options.subject,
      html,
      text,
      replyTo: options.replyTo,
    });
  } catch (error) {
    console.error("[notifyOwner] failed to send:", error);
  }
}
