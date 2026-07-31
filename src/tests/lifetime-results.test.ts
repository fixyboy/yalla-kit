import { describe, expect, it } from "vitest";
import { normalizeLifetimeRedemptionResult } from "@/lib/lifetime/types";

describe("lifetime redemption results", () => {
  it("keeps every database result the UI understands", () => {
    for (const result of [
      "redeemed",
      "invalid",
      "disabled",
      "expired",
      "used",
      "already_redeemed",
      "unauthorized",
    ]) {
      expect(normalizeLifetimeRedemptionResult(result)).toBe(result);
    }
  });

  it("maps unexpected values to a generic error", () => {
    expect(normalizeLifetimeRedemptionResult("future-result")).toBe("error");
    expect(normalizeLifetimeRedemptionResult(null)).toBe("error");
  });
});
