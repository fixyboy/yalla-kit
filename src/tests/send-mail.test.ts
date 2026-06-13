import { afterEach, describe, expect, it } from "vitest";
import {
  emailAddress,
  emailDomain,
  emailProvider,
  resolveMailFrom,
  senderAddress,
} from "@/lib/email/send-mail";

describe("emailDomain", () => {
  it("parses bare addresses", () => {
    expect(emailDomain("hello@example.com")).toBe("example.com");
  });

  it("parses display-name addresses", () => {
    expect(emailDomain("Yalla Kit <no-reply@Example.COM>")).toBe("example.com");
  });

  it("returns null for non-addresses", () => {
    expect(emailDomain("not an email")).toBeNull();
  });
});

describe("resolveMailFrom", () => {
  it("falls back to the authenticated mailbox with the app display name", () => {
    const result = resolveMailFrom({
      user: "hello@myapp.com",
      appName: "My App",
    });
    expect(result.from).toBe("My App <hello@myapp.com>");
    expect(result.aligned).toBe(true);
  });

  it("keeps an explicit MAIL_FROM on the same domain (aligned)", () => {
    const result = resolveMailFrom({
      user: "smtp@myapp.com",
      from: "My App <no-reply@myapp.com>",
    });
    expect(result.from).toBe("My App <no-reply@myapp.com>");
    expect(result.aligned).toBe(true);
  });

  it("flags a MAIL_FROM on a different domain as misaligned", () => {
    const result = resolveMailFrom({
      user: "hello@myapp.com",
      from: "My App <hello@otherdomain.com>",
    });
    expect(result.aligned).toBe(false);
  });
});

describe("emailAddress", () => {
  it("parses bare and display-name addresses", () => {
    expect(emailAddress("hi@example.com")).toBe("hi@example.com");
    expect(emailAddress("My App <hi@example.com>")).toBe("hi@example.com");
    expect(emailAddress("nope")).toBeNull();
  });
});

describe("email provider selection", () => {
  const original = {
    provider: process.env.EMAIL_PROVIDER,
    smtpUser: process.env.SMTP_USER,
    mailFrom: process.env.MAIL_FROM,
  };

  afterEach(() => {
    process.env.EMAIL_PROVIDER = original.provider;
    process.env.SMTP_USER = original.smtpUser;
    process.env.MAIL_FROM = original.mailFrom;
  });

  it("defaults to smtp when EMAIL_PROVIDER is unset or unknown", () => {
    delete process.env.EMAIL_PROVIDER;
    expect(emailProvider()).toBe("smtp");
    process.env.EMAIL_PROVIDER = "something-else";
    expect(emailProvider()).toBe("smtp");
  });

  it("selects resend case-insensitively", () => {
    process.env.EMAIL_PROVIDER = "Resend";
    expect(emailProvider()).toBe("resend");
  });

  it("senderAddress uses SMTP_USER for smtp, MAIL_FROM address for resend", () => {
    process.env.EMAIL_PROVIDER = "smtp";
    process.env.SMTP_USER = "hello@myapp.com";
    expect(senderAddress()).toBe("hello@myapp.com");

    process.env.EMAIL_PROVIDER = "resend";
    process.env.MAIL_FROM = "My App <hi@myapp.com>";
    expect(senderAddress()).toBe("hi@myapp.com");
  });
});
