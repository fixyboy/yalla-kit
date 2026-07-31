import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { renderEmailDocument } from "@/lib/email/template-shell";

describe("shared email presentation", () => {
  it("renders the correct reading direction", () => {
    const english = renderEmailDocument({
      locale: "en",
      subject: "Hello",
      preview: "Preview",
      eyebrow: "Update",
      title: "Ready",
      paragraphs: ["Body"],
    });
    const arabic = renderEmailDocument({
      locale: "ar",
      subject: "مرحباً",
      preview: "معاينة",
      eyebrow: "تحديث",
      title: "جاهز",
      paragraphs: ["النص"],
    });

    expect(english.html).toContain('dir="ltr"');
    expect(arabic.html).toContain('dir="rtl"');
  });

  it("escapes user-controlled detail values and keeps a text fallback", () => {
    const email = renderEmailDocument({
      locale: "en",
      subject: "Receipt",
      preview: "Preview",
      eyebrow: "Payment",
      title: "Received",
      paragraphs: ["Thank you"],
      details: [{ label: "Item", value: "<script>alert(1)</script>" }],
      cta: { label: "Open", url: "https://example.com/billing" },
    });

    expect(email.html).not.toContain("<script>alert(1)</script>");
    expect(email.html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(email.text).toContain("https://example.com/billing");
  });
});

describe("Supabase auth email templates", () => {
  const root = resolve(process.cwd(), "supabase", "email-templates");
  const templates = [
    "confirmation.html",
    "magic-link.html",
    "recovery.html",
    "email-change.html",
  ];

  it.each(templates)("keeps the verified confirmation URL in %s", (file) => {
    const html = readFileSync(resolve(root, file), "utf8");
    expect(html).toContain("{{ .ConfirmationURL }}");
    expect(html).toContain('dir="rtl"');
    expect(html).toContain('dir="ltr"');
  });

  it("keeps the new-email variable in the email change template", () => {
    const html = readFileSync(resolve(root, "email-change.html"), "utf8");
    expect(html).toContain("{{ .NewEmail }}");
  });
});
