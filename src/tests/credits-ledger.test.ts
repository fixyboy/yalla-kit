import { describe, expect, it } from "vitest";
import {
  computeBalancesByType,
  creditDelta,
  summarizeCreditMetadata,
} from "@/lib/credits/ledger";

describe("credit ledger", () => {
  it("keeps each credit type independent", () => {
    expect(
      computeBalancesByType([
        { type: "credit", creditType: "standard", amount: 100 },
        { type: "debit", creditType: "standard", amount: 25 },
        { type: "expired", creditType: "standard", amount: 5 },
        { type: "credit", creditType: "unknown", amount: 999 },
      ]),
    ).toEqual({ standard: 70 });
  });

  it("treats every non-credit ledger event as a deduction", () => {
    expect(creditDelta({ type: "credit", amount: 10 })).toBe(10);
    expect(creditDelta({ type: "debit", amount: 10 })).toBe(-10);
    expect(creditDelta({ type: "expired", amount: 10 })).toBe(-10);
  });

  it("reads safe display metadata and ignores malformed JSON values", () => {
    expect(
      summarizeCreditMetadata({ reason: "Support correction", packId: "growth" }),
    ).toEqual({ reason: "Support correction", packId: "growth" });
    expect(summarizeCreditMetadata(["not", "an", "object"])).toEqual({
      reason: null,
      packId: null,
    });
    expect(summarizeCreditMetadata({ reason: 12, adminEmail: "private@example.com" })).toEqual({
      reason: null,
      packId: null,
    });
  });
});
