import "server-only";

import { hasSupabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import {
  localizePlanPresentations,
  type PlanPresentationMap,
  type PlanPresentationRow,
} from "@/lib/plans/presentation";

/** Public, optional display overrides. Static config remains the fallback. */
export async function getPlanPresentations(
  locale: string,
): Promise<PlanPresentationMap> {
  if (!hasSupabaseEnv()) return {};

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("plan_presentations")
      .select(
        "plan_id, name_en, name_ar, description_en, description_ar, features_en, features_ar, highlighted, hidden",
      );

    if (error || !data) return {};
    return localizePlanPresentations(data as PlanPresentationRow[], locale);
  } catch {
    // A project upgrading incrementally may not have migration 0012 yet.
    return {};
  }
}
