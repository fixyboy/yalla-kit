import { appConfig, isRtl, type Locale } from "@/config/app.config";

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

export interface EmailDetail {
  label: string;
  value: string;
}

export interface EmailDocumentOptions {
  locale: Locale;
  subject: string;
  preview: string;
  eyebrow: string;
  title: string;
  paragraphs: string[];
  cta?: { label: string; url: string };
  details?: EmailDetail[];
  note?: string;
}

export function escapeEmailHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function textVersion(options: EmailDocumentOptions): string {
  const blocks = [
    options.title,
    ...options.paragraphs,
    ...(options.details ?? []).map(
      ({ label, value }) => `${label}: ${value}`,
    ),
    options.cta ? `${options.cta.label}: ${options.cta.url}` : null,
    options.note ?? null,
  ];
  return blocks.filter(Boolean).join("\n\n");
}

/**
 * Shared email presentation for app mail and development previews.
 * All dynamic text is escaped before entering the HTML document.
 */
export function renderEmailDocument(
  options: EmailDocumentOptions,
): RenderedEmail {
  const dir = isRtl(options.locale) ? "rtl" : "ltr";
  const align = dir === "rtl" ? "right" : "left";
  const safe = escapeEmailHtml;
  const details = (options.details ?? [])
    .map(
      ({ label, value }) => `
        <tr>
          <td style="padding:10px 0;color:#64748b;font-size:13px;vertical-align:top;">${safe(label)}</td>
          <td style="padding:10px 0;color:#0f172a;font-size:14px;font-weight:700;vertical-align:top;text-align:${dir === "rtl" ? "left" : "right"};">${safe(value)}</td>
        </tr>`,
    )
    .join("");
  const paragraphs = options.paragraphs
    .map(
      (paragraph) =>
        `<p style="margin:0 0 16px;color:#334155;font-size:15px;line-height:1.8;">${safe(paragraph)}</p>`,
    )
    .join("");
  const cta = options.cta
    ? `<p style="margin:28px 0 8px;">
        <a href="${safe(options.cta.url)}" style="display:inline-block;background:#0f172a;color:#ffffff;text-decoration:none;padding:13px 22px;border-radius:999px;font-size:14px;font-weight:800;letter-spacing:.01em;">${safe(options.cta.label)}</a>
      </p>`
    : "";
  const note = options.note
    ? `<p style="margin:24px 0 0;padding-top:20px;border-top:1px solid #e2e8f0;color:#64748b;font-size:12px;line-height:1.7;">${safe(options.note)}</p>`
    : "";

  return {
    subject: options.subject,
    text: textVersion(options),
    html: `<!doctype html>
<html lang="${options.locale}" dir="${dir}">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>${safe(options.subject)}</title>
  </head>
  <body style="margin:0;padding:0;background:#eef2f6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Tahoma,Arial,sans-serif;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${safe(options.preview)}</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#eef2f6;padding:32px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;background:#ffffff;border:1px solid #dbe3ec;border-radius:24px;overflow:hidden;box-shadow:0 18px 50px rgba(15,23,42,.08);">
            <tr>
              <td style="height:8px;background:linear-gradient(90deg,#0f172a 0%,#0f172a 72%,#f59e0b 72%,#f59e0b 100%);"></td>
            </tr>
            <tr>
              <td style="padding:28px 32px 8px;text-align:${align};">
                <table role="presentation" cellspacing="0" cellpadding="0">
                  <tr>
                    <td style="width:38px;height:38px;border-radius:12px;background:#0f172a;color:#ffffff;text-align:center;font-size:13px;font-weight:900;">YK</td>
                    <td style="padding:0 12px;color:#0f172a;font-size:15px;font-weight:800;">${safe(appConfig.name)}</td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:24px 32px 34px;text-align:${align};">
                <p style="margin:0 0 10px;color:#d97706;font-size:11px;font-weight:900;letter-spacing:.14em;text-transform:uppercase;">${safe(options.eyebrow)}</p>
                <h1 style="margin:0 0 20px;color:#0f172a;font-size:30px;line-height:1.25;letter-spacing:-.02em;">${safe(options.title)}</h1>
                ${paragraphs}
                ${details ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:22px 0;background:#f8fafc;border:1px solid #e2e8f0;border-radius:16px;padding:8px 16px;">${details}</table>` : ""}
                ${cta}
                ${note}
              </td>
            </tr>
          </table>
          <p style="margin:18px 0 0;color:#94a3b8;font-size:11px;text-align:center;">${safe(appConfig.name)}</p>
        </td>
      </tr>
    </table>
  </body>
</html>`,
  };
}
