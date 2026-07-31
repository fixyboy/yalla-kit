import { beforeEach, describe, expect, it, vi } from "vitest";
import { findPackByProviderId, type CreditPack } from "@/config/credits.config";
import { creditTransactions, webhookEvents } from "@/db/schema";
import type { CreditGrant } from "@/lib/payments/types";

// The payments modules are server-only; neutralize the guard for tests.
vi.mock("server-only", () => ({}));

// ---------------------------------------------------------------------------
// In-memory fake of the drizzle call chains applyCreditGrant uses.
// ---------------------------------------------------------------------------

const seenEvents = new Set<string>();
const seenPaymentIds = new Set<string>();
const ledgerInserts: Record<string, unknown>[] = [];
const processedEventIds: string[] = [];

const fakeDb = {
  insert(table: unknown) {
    return {
      values(vals: Record<string, unknown>) {
        if (table === webhookEvents) {
          return {
            onConflictDoNothing() {
              return {
                returning() {
                  const key = `${vals.provider}:${vals.eventId}`;
                  if (seenEvents.has(key)) return Promise.resolve([]);
                  seenEvents.add(key);
                  return Promise.resolve([{ id: key }]);
                },
              };
            },
          };
        }
        if (table === creditTransactions) {
          return {
            onConflictDoNothing() {
              return {
                returning() {
                  const paymentId = vals.paymentId as string;
                  if (seenPaymentIds.has(paymentId)) return Promise.resolve([]);
                  seenPaymentIds.add(paymentId);
                  ledgerInserts.push(vals);
                  return Promise.resolve([{ id: paymentId }]);
                },
              };
            },
          };
        }
        throw new Error("unexpected insert");
      },
    };
  },
  update(table: unknown) {
    return {
      set(vals: Record<string, unknown>) {
        return {
          where() {
            if (table === webhookEvents) {
              processedEventIds.push(vals.processedAt ? "processed" : "");
            }
            return Promise.resolve();
          },
        };
      },
    };
  },
};

vi.mock("@/db", () => ({ getDb: () => fakeDb }));

const { applyCreditGrant } = await import("@/lib/payments/apply-credit-grant");

function makeGrant(overrides: Partial<CreditGrant> = {}): CreditGrant {
  return {
    provider: "stripe",
    eventId: "evt_1",
    eventType: "checkout.session.completed",
    userId: "user_1",
    packId: "starter",
    credits: 100,
    creditType: "standard",
    paymentId: "pi_1",
    payload: {},
    ...overrides,
  };
}

beforeEach(() => {
  seenEvents.clear();
  seenPaymentIds.clear();
  ledgerInserts.length = 0;
  processedEventIds.length = 0;
});

describe("applyCreditGrant", () => {
  it("applies a grant once and inserts the correct ledger row", async () => {
    const result = await applyCreditGrant(makeGrant());
    expect(result).toBe("applied");
    expect(ledgerInserts).toHaveLength(1);
    expect(ledgerInserts[0]).toMatchObject({
      userId: "user_1",
      type: "credit",
      creditType: "standard",
      amount: 100,
      paymentId: "pi_1",
      expiresAt: null,
      metadata: { packId: "starter" },
    });
  });

  it("is idempotent: a duplicate event id is rejected before any ledger insert", async () => {
    const first = await applyCreditGrant(makeGrant());
    const second = await applyCreditGrant(makeGrant());
    expect(first).toBe("applied");
    expect(second).toBe("duplicate");
    expect(ledgerInserts).toHaveLength(1);
  });

  it("returns duplicate when the payment id collides with a fresh event id", async () => {
    const first = await applyCreditGrant(makeGrant({ eventId: "evt_a" }));
    const second = await applyCreditGrant(
      makeGrant({ eventId: "evt_b", paymentId: "pi_1" }),
    );
    expect(first).toBe("applied");
    expect(second).toBe("duplicate");
    expect(ledgerInserts).toHaveLength(1);
  });

  it("cannot attribute a grant with no user id", async () => {
    const result = await applyCreditGrant(
      makeGrant({ eventId: "evt_c", userId: null }),
    );
    expect(result).toBe("unattributed");
    expect(ledgerInserts).toHaveLength(0);
  });
});

describe("findPackByProviderId", () => {
  const testPacks: CreditPack[] = [
    {
      id: "starter",
      credits: 100,
      price: 9,
      creditType: "standard",
      providerIds: { stripe: "price_starter", polar: "prod_starter" },
    },
  ];

  it("maps a stripe price id to its pack", () => {
    expect(
      findPackByProviderId("stripe", "price_starter", testPacks),
    ).toMatchObject({ id: "starter" });
  });

  it("maps a polar product id to its pack", () => {
    expect(
      findPackByProviderId("polar", "prod_starter", testPacks),
    ).toMatchObject({ id: "starter" });
  });

  it("returns null for unknown ids", () => {
    expect(findPackByProviderId("stripe", "price_nope", testPacks)).toBeNull();
  });
});
