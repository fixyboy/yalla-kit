import { describe, expect, it } from "vitest";
import { retryDelaySeconds, truncateJobError } from "@/lib/jobs/retry";

describe("background job retries", () => {
  it("uses capped exponential backoff", () => {
    expect(retryDelaySeconds(1)).toBe(60);
    expect(retryDelaySeconds(2)).toBe(120);
    expect(retryDelaySeconds(3)).toBe(240);
    expect(retryDelaySeconds(99)).toBe(3600);
  });

  it("stores bounded error text", () => {
    expect(truncateJobError(new Error("mail offline"))).toBe("mail offline");
    expect(truncateJobError("x".repeat(2000))).toHaveLength(1000);
  });
});
