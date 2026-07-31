import type { CreditType } from "@/config/credits.config";
import { creditTypes } from "@/config/credits.config";

export type CreditTransactionType = "credit" | "debit" | "expired";

export interface CreditLedgerRow {
  type: string;
  creditType: string;
  amount: number;
}

/** Converts an append-only ledger row into its signed balance delta. */
export function creditDelta(row: Pick<CreditLedgerRow, "type" | "amount">) {
  return row.type === "credit" ? row.amount : -row.amount;
}

/** Computes every configured balance independently, including empty ones. */
export function computeBalancesByType(
  rows: readonly CreditLedgerRow[],
  configuredTypes: readonly CreditType[] = creditTypes,
): Record<CreditType, number> {
  const balances = Object.fromEntries(
    configuredTypes.map((creditType) => [creditType, 0]),
  ) as Record<CreditType, number>;

  for (const row of rows) {
    if (!configuredTypes.includes(row.creditType as CreditType)) continue;
    const creditType = row.creditType as CreditType;
    balances[creditType] += creditDelta(row);
  }

  return balances;
}

export interface CreditMetadataSummary {
  reason: string | null;
  packId: string | null;
}

export interface CreditHistoryItem {
  id: string;
  type: CreditTransactionType;
  creditType: CreditType;
  amount: number;
  reason: string | null;
  packId: string | null;
  createdAt: string;
}

/** Reads only the two safe display fields from arbitrary JSON metadata. */
export function summarizeCreditMetadata(
  metadata: unknown,
): CreditMetadataSummary {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
    return { reason: null, packId: null };
  }

  const values = metadata as Record<string, unknown>;
  return {
    reason: typeof values.reason === "string" ? values.reason : null,
    packId: typeof values.packId === "string" ? values.packId : null,
  };
}
