import { describe, expect, it } from "vitest";
import {
  isImpersonationBlockedPath,
  parseImpersonationMarker,
} from "@/lib/auth/impersonation";

describe("isImpersonationBlockedPath", () => {
  it("blocks account security, money, and admin areas", () => {
    expect(isImpersonationBlockedPath("/ar/app/settings")).toBe(true);
    expect(isImpersonationBlockedPath("/en/app/billing")).toBe(true);
    expect(isImpersonationBlockedPath("/en/app/credits")).toBe(true);
    expect(isImpersonationBlockedPath("/ar/app/lifetime")).toBe(true);
    expect(isImpersonationBlockedPath("/ar/app/admin")).toBe(true);
    expect(isImpersonationBlockedPath("/ar/app/admin/users")).toBe(true);
  });

  it("allows the dashboard and regular product pages", () => {
    expect(isImpersonationBlockedPath("/ar/app")).toBe(false);
    expect(isImpersonationBlockedPath("/en/app/")).toBe(false);
    expect(isImpersonationBlockedPath("/en/app/projects")).toBe(false);
  });

  it("ignores non-app paths", () => {
    expect(isImpersonationBlockedPath("/en/pricing")).toBe(false);
    expect(isImpersonationBlockedPath("/ar/blog/settings")).toBe(false);
    expect(isImpersonationBlockedPath("/api/billing/checkout")).toBe(false);
  });
});

describe("parseImpersonationMarker", () => {
  it("parses a valid marker", () => {
    expect(
      parseImpersonationMarker(
        JSON.stringify({ adminEmail: "a@x.com", targetEmail: "t@x.com" }),
      ),
    ).toEqual({ adminEmail: "a@x.com", targetEmail: "t@x.com" });
  });

  it("rejects garbage, partial objects, and absence", () => {
    expect(parseImpersonationMarker(undefined)).toBeNull();
    expect(parseImpersonationMarker("not json")).toBeNull();
    expect(
      parseImpersonationMarker(JSON.stringify({ adminEmail: "a@x.com" })),
    ).toBeNull();
  });
});
