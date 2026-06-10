import { createClient } from "@/lib/supabase/server";
import { hasSupabaseEnv } from "@/lib/env";
import {
  getPlan,
  defaultPlanId,
  type Plan,
} from "@/config/plans.config";

/**
 * Resolves the signed-in user's plan from their `profiles` row
 * (created automatically by the on_auth_user_created trigger  - 
 * see supabase/migrations/0001_profiles.sql).
 * Falls back to the free plan when signed out or unconfigured.
 */
export async function getUserPlan(): Promise<Plan> {
  if (!hasSupabaseEnv()) {
    return getPlan(defaultPlanId);
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return getPlan(defaultPlanId);
  }

  const { data } = await supabase
    .from("profiles")
    .select("plan_id")
    .eq("user_id", user.id)
    .single();

  return getPlan(data?.plan_id ?? defaultPlanId);
}
