import { beforeEach, describe, expect, it, vi } from "vitest";

// expire-credits.ts is server-only; neutralize the guard for tests.
vi.mock("server-only", () => ({}));

// ---------------------------------------------------------------------------
// In-memory fake of the drizzle call chains expireCredits uses.
//
// Two distinct select() shapes are used by the implementation:
//   - findExpiringCredits selects { id, userId, creditType, amount }
//   - getLedgerRows selects { type, amount }
// The fake tells them apart by the presence of "id" in the requested
// columns, then serves canned rows: candidateRows for the first, and one
// entry off ledgerRowsQueue (FIFO, one push per candidate processed) for
// the second. This keeps the fake decoupled from the real where() clause
// (which is an opaque drizzle expression tree) while still exercising the
// exact chain shapes the implementation calls.
// ---------------------------------------------------------------------------

type ExpiringCredit = {
  id: string;
  userId: string;
  creditType: string;
  amount: number;
};

type LedgerRow = { type: string; amount: number };

const candidateRows: ExpiringCredit[] = [];
const ledgerRowsQueue: LedgerRow[][] = [];
const insertedPaymentIds = new Set<string>();
const insertedRows: Record<string, unknown>[] = [];

const fakeDb = {
  select(columns?: Record<string, unknown>) {
    return {
      from() {
        return {
          where() {
            if (columns && "id" in columns) {
              return Promise.resolve(candidateRows);
            }
            return Promise.resolve(ledgerRowsQueue.shift() ?? []);
          },
        };
      },
    };
  },
  insert() {
    return {
      values(vals: Record<string, unknown>) {
        return {
          onConflictDoNothing() {
            return {
              returning() {
                const paymentId = vals.paymentId as string;
                if (insertedPaymentIds.has(paymentId)) {
                  return Promise.resolve([]);
                }
                insertedPaymentIds.add(paymentId);
                insertedRows.push(vals);
                return Promise.resolve([{ id: paymentId }]);
              },
            };
          },
        };
      },
    };
  },
};

vi.mock("@/db", () => ({ getDb: () => fakeDb }));

const { expireCredits, computeBalance } = await import(
  "@/lib/credits/expire-credits"
);

beforeEach(() => {
  candidateRows.length = 0;
  ledgerRowsQueue.length = 0;
  insertedPaymentIds.clear();
  insertedRows.length = 0;
});

describe("computeBalance", () => {
  it("sums credits minus debits minus expired", () => {
    expect(
      computeBalance([
        { type: "credit", amount: 100 },
        { type: "debit", amount: 30 },
        { type: "expired", amount: 20 },
      ]),
    ).toBe(50);
  });
});

describe("expireCredits", () => {
  it("expires an old credit fully when the balance is untouched", async () => {
    candidateRows.push({ id: "c1", userId: "u1", creditType: "ai", amount: 100 });
    ledgerRowsQueue.push([{ type: "credit", amount: 100 }]);

    const result = await expireCredits(new Date("2026-01-01T00:00:00Z"));

    expect(result).toEqual({ expired: 1, skipped: 0 });
    expect(insertedRows).toEqual([
      expect.objectContaining({
        userId: "u1",
        type: "expired",
        creditType: "ai",
        amount: 100,
        paymentId: "expire:c1",
        metadata: { expiredCreditId: "c1" },
      }),
    ]);
  });

  it("expires only the remaining balance when some credits were spent", async () => {
    candidateRows.push({ id: "c1", userId: "u1", creditType: "ai", amount: 100 });
    ledgerRowsQueue.push([
      { type: "credit", amount: 100 },
      { type: "debit", amount: 40 },
    ]);

    const result = await expireCredits(new Date("2026-01-01T00:00:00Z"));

    expect(result).toEqual({ expired: 1, skipped: 0 });
    expect(insertedRows).toEqual([
      expect.objectContaining({ amount: 60, paymentId: "expire:c1" }),
    ]);
  });

  it("skips (no insert) when the balance is already zero", async () => {
    candidateRows.push({ id: "c1", userId: "u1", creditType: "ai", amount: 100 });
    ledgerRowsQueue.push([
      { type: "credit", amount: 100 },
      { type: "debit", amount: 100 },
    ]);

    const result = await expireCredits(new Date("2026-01-01T00:00:00Z"));

    expect(result).toEqual({ expired: 0, skipped: 1 });
    expect(insertedRows).toHaveLength(0);
  });

  it("does not double-expire on a re-run (unique payment_id conflict)", async () => {
    candidateRows.push({ id: "c1", userId: "u1", creditType: "ai", amount: 100 });
    ledgerRowsQueue.push([{ type: "credit", amount: 100 }]);

    const first = await expireCredits(new Date("2026-01-01T00:00:00Z"));
    expect(first).toEqual({ expired: 1, skipped: 0 });
    expect(insertedRows).toHaveLength(1);

    // The candidate row is still a "credit" past its expires_at forever
    // (append-only ledger), so a re-run sees it again. Simulate the
    // balance query still finding the grant before its own expiry entry
    // is accounted for: the unique payment_id constraint is what actually
    // prevents the double count.
    ledgerRowsQueue.push([{ type: "credit", amount: 100 }]);

    const second = await expireCredits(new Date("2026-01-02T00:00:00Z"));
    expect(second).toEqual({ expired: 0, skipped: 1 });
    expect(insertedRows).toHaveLength(1);
  });
});
