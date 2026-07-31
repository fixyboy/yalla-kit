"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { IMPERSONATION_COOKIE } from "@/lib/auth/impersonation";
import { createClient } from "@/lib/supabase/server";
import { isPlanId } from "@/lib/plans/presentation";
import {
  normalizeLifetimeRedemptionResult,
  type LifetimeRedemptionState,
} from "@/lib/lifetime/types";

const codeSchema = z
  .string()
  .trim()
  .min(3)
  .max(80)
  .transform((value) => value.toUpperCase())
  .pipe(z.string().regex(/^[A-Z0-9-]+$/));

export async function redeemLifetimeCode(
  _previousState: LifetimeRedemptionState,
  formData: FormData,
): Promise<LifetimeRedemptionState> {
  const cookieStore = await cookies();
  if (cookieStore.get(IMPERSONATION_COOKIE)) {
    return { result: "blocked", planId: null };
  }

  const parsed = codeSchema.safeParse(formData.get("code"));
  if (!parsed.success) return { result: "invalid", planId: null };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { result: "unauthorized", planId: null };

  const { data, error } = await supabase.rpc("redeem_lifetime_code", {
    p_code: parsed.data,
  });
  if (error || !data?.[0]) return { result: "error", planId: null };

  const row = data[0] as { result?: unknown; granted_plan_id?: unknown };
  const planId =
    typeof row.granted_plan_id === "string" && isPlanId(row.granted_plan_id)
      ? row.granted_plan_id
      : null;
  const result = normalizeLifetimeRedemptionResult(row.result);

  if (result === "redeemed") {
    revalidatePath("/[locale]/(app)/app", "layout");
  }

  return { result, planId };
}
