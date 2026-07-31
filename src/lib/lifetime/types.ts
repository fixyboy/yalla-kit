import type { PlanId } from "@/config/plans.config";

export const lifetimeRedemptionResults = [
  "idle",
  "redeemed",
  "invalid",
  "disabled",
  "expired",
  "used",
  "already_redeemed",
  "unauthorized",
  "blocked",
  "error",
] as const;

export type LifetimeRedemptionResult =
  (typeof lifetimeRedemptionResults)[number];

export interface LifetimeRedemptionState {
  result: LifetimeRedemptionResult;
  planId: PlanId | null;
}

export function normalizeLifetimeRedemptionResult(
  value: unknown,
): LifetimeRedemptionResult {
  return lifetimeRedemptionResults.includes(
    value as LifetimeRedemptionResult,
  )
    ? (value as LifetimeRedemptionResult)
    : "error";
}
