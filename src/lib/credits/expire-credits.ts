import "server-only";

import { and, eq, isNotNull, lte } from "drizzle-orm";
import { getDb } from "@/db";
import { creditTransactions } from "@/db/schema";

type Db = ReturnType<typeof getDb>;

type ExpiringCredit = {
  id: string;
  userId: string;
  creditType: string;
  amount: number;
};

type LedgerRow = {
  type: string;
  amount: number;
};

/**
 * Sums a user's ledger rows for one credit type into a balance: credits
 * minus debits minus prior expirations. Pure so the balance math is
 * trivial to unit test without a database.
 */
export function computeBalance(rows: LedgerRow[]): number {
  return rows.reduce((total, row) => {
    return row.type === "credit" ? total + row.amount : total - row.amount;
  }, 0);
}

async function findExpiringCredits(
  db: Db,
  now: Date,
): Promise<ExpiringCredit[]> {
  return db
    .select({
      id: creditTransactions.id,
      userId: creditTransactions.userId,
      creditType: creditTransactions.creditType,
      amount: creditTransactions.amount,
    })
    .from(creditTransactions)
    .where(
      and(
        eq(creditTransactions.type, "credit"),
        isNotNull(creditTransactions.expiresAt),
        lte(creditTransactions.expiresAt, now),
      ),
    );
}

async function getLedgerRows(
  db: Db,
  userId: string,
  creditType: string,
): Promise<LedgerRow[]> {
  return db
    .select({
      type: creditTransactions.type,
      amount: creditTransactions.amount,
    })
    .from(creditTransactions)
    .where(
      and(
        eq(creditTransactions.userId, userId),
        eq(creditTransactions.creditType, creditType),
      ),
    );
}

async function insertExpiry(
  db: Db,
  row: ExpiringCredit,
  amount: number,
): Promise<boolean> {
  const inserted = await db
    .insert(creditTransactions)
    .values({
      userId: row.userId,
      type: "expired",
      creditType: row.creditType,
      amount,
      paymentId: `expire:${row.id}`,
      metadata: { expiredCreditId: row.id },
    })
    .onConflictDoNothing()
    .returning({ id: creditTransactions.id });
  return inserted.length > 0;
}

/**
 * Expires credit grants whose expires_at has passed.
 *
 * Model: simple last-write expiry, not FIFO lot accounting. Each expiring
 * credit row is capped at the user's CURRENT balance for that credit type
 * (sum of credits minus debits minus prior expirations) so a user who
 * already spent the credits is not double-charged; it does not track which
 * specific grant funded which spend, that would need a real FIFO ledger
 * walk. Intentionally boilerplate-simple, swap in proper lot tracking if
 * your product needs precise oldest-credit-first expiry.
 *
 * Idempotent: the expiry row's payment_id is "expire:<originalRowId>",
 * unique-constrained, so re-running never double-expires the same grant.
 *
 * Rows are processed sequentially (not in parallel) for correctness over
 * speed, expiry volumes are expected to be tiny.
 */
export async function expireCredits(
  now: Date = new Date(),
): Promise<{ expired: number; skipped: number }> {
  const db = getDb();
  const candidates = await findExpiringCredits(db, now);

  let expired = 0;
  let skipped = 0;

  for (const row of candidates) {
    const ledgerRows = await getLedgerRows(db, row.userId, row.creditType);
    const balance = computeBalance(ledgerRows);
    const amount = Math.min(row.amount, balance);

    if (amount <= 0) {
      skipped++;
      continue;
    }

    const didInsert = await insertExpiry(db, row, amount);
    if (didInsert) {
      expired++;
    } else {
      skipped++;
    }
  }

  return { expired, skipped };
}
