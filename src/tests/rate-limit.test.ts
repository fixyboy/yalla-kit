import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { rateLimit, clientKey } from "@/lib/rate-limit";

describe("rateLimit", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  // No Upstash env in tests, so these exercise the in-memory fallback.
  it("allows up to the limit within a window, then blocks", async () => {
    const key = `test-${Math.random()}`;
    expect(await rateLimit(key, 3, 60_000)).toBe(true);
    expect(await rateLimit(key, 3, 60_000)).toBe(true);
    expect(await rateLimit(key, 3, 60_000)).toBe(true);
    expect(await rateLimit(key, 3, 60_000)).toBe(false);
    expect(await rateLimit(key, 3, 60_000)).toBe(false);
  });

  it("resets after the window passes", async () => {
    const key = `test-${Math.random()}`;
    expect(await rateLimit(key, 1, 60_000)).toBe(true);
    expect(await rateLimit(key, 1, 60_000)).toBe(false);

    vi.advanceTimersByTime(60_001);
    expect(await rateLimit(key, 1, 60_000)).toBe(true);
  });

  it("tracks keys independently", async () => {
    const a = `test-a-${Math.random()}`;
    const b = `test-b-${Math.random()}`;
    expect(await rateLimit(a, 1, 60_000)).toBe(true);
    expect(await rateLimit(a, 1, 60_000)).toBe(false);
    expect(await rateLimit(b, 1, 60_000)).toBe(true);
  });
});

describe("clientKey", () => {
  it("uses the first x-forwarded-for entry, scoped", () => {
    const request = new Request("http://localhost/api/waitlist", {
      headers: { "x-forwarded-for": "203.0.113.7, 10.0.0.1" },
    });
    expect(clientKey(request, "waitlist")).toBe("waitlist:203.0.113.7");
  });

  it("falls back to a shared local key without the header", () => {
    const request = new Request("http://localhost/api/waitlist");
    expect(clientKey(request, "waitlist")).toBe("waitlist:local");
  });
});
