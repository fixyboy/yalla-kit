import { describe, expect, it } from "vitest";
import { emailDomain, resolveMailFrom } from "@/lib/email/send-mail";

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
