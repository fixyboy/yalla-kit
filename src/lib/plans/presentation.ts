import type { PlanId } from "@/config/plans.config";
import { plans } from "@/config/plans.config";

export interface PlanPresentationRow {
  plan_id: string;
  name_en: string;
  name_ar: string;
  description_en: string;
  description_ar: string;
  features_en: unknown;
  features_ar: unknown;
  highlighted: boolean;
  hidden: boolean;
}

export interface LocalizedPlanPresentation {
  planId: PlanId;
  name: string;
  description: string;
  features: string[];
  highlighted: boolean;
  hidden: boolean;
}

export type PlanPresentationMap = Partial<
  Record<PlanId, LocalizedPlanPresentation>
>;

export function isPlanId(value: string): value is PlanId {
  return plans.some((plan) => plan.id === value);
}

function toFeatureList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (feature): feature is string =>
      typeof feature === "string" && feature.trim().length > 0,
  );
}

/** Localizes database presentation rows without changing plan identity. */
export function localizePlanPresentations(
  rows: readonly PlanPresentationRow[],
  locale: string,
): PlanPresentationMap {
  const useArabic = locale === "ar";
  const result: PlanPresentationMap = {};

  for (const row of rows) {
    if (!isPlanId(row.plan_id)) continue;
    result[row.plan_id] = {
      planId: row.plan_id,
      name: useArabic ? row.name_ar : row.name_en,
      description: useArabic ? row.description_ar : row.description_en,
      features: toFeatureList(
        useArabic ? row.features_ar : row.features_en,
      ),
      highlighted: row.highlighted,
      hidden: row.hidden,
    };
  }

  return result;
}
