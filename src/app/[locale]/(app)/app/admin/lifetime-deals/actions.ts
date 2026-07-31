"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { plans } from "@/config/plans.config";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";

const generateSchema = z.object({
  prefix: z.string().regex(/^[A-Z0-9]{2,12}$/),
  count: z.coerce.number().int().min(1).max(100),
  planId: z.enum(plans.map((plan) => plan.id) as [string, ...string[]]),
  maxRedemptions: z.coerce.number().int().min(1).max(10000),
  expiresAt: z.string().max(40),
});

function generateCode(prefix: string) {
  const uniquePart = randomUUID().replaceAll("-", "").slice(0, 12).toUpperCase();
  return `${prefix}-${uniquePart}`;
}

export async function generateLifetimeCodes(formData: FormData) {
  const { user } = await requireAdmin();
  const parsed = generateSchema.safeParse({
    prefix: String(formData.get("prefix") ?? "").trim().toUpperCase(),
    count: formData.get("count"),
    planId: formData.get("planId"),
    maxRedemptions: formData.get("maxRedemptions"),
    expiresAt: String(formData.get("expiresAt") ?? "").trim(),
  });
  if (!parsed.success) throw new Error("Invalid lifetime-code settings");

  const expiresAt = parsed.data.expiresAt
    ? new Date(parsed.data.expiresAt)
    : null;
  if (expiresAt && Number.isNaN(expiresAt.getTime())) {
    throw new Error("Invalid expiry date");
  }

  const rows = Array.from({ length: parsed.data.count }, () => ({
    code: generateCode(parsed.data.prefix),
    plan_id: parsed.data.planId,
    max_redemptions: parsed.data.maxRedemptions,
    expires_at: expiresAt?.toISOString() ?? null,
    created_by: user.id,
  }));

  const admin = createAdminClient();
  const { error } = await admin.from("lifetime_codes").insert(rows);
  if (error) throw new Error("Failed to generate lifetime codes");

  revalidatePath("/[locale]/(app)/app/admin/lifetime-deals", "page");
}

const expireSchema = z.object({ codeId: z.uuid() });

export async function expireLifetimeCode(formData: FormData) {
  await requireAdmin();
  const parsed = expireSchema.safeParse({ codeId: formData.get("codeId") });
  if (!parsed.success) throw new Error("Invalid lifetime code");

  const admin = createAdminClient();
  const { error } = await admin
    .from("lifetime_codes")
    .update({ disabled_at: new Date().toISOString() })
    .eq("id", parsed.data.codeId)
    .is("disabled_at", null);
  if (error) throw new Error("Failed to expire lifetime code");

  revalidatePath("/[locale]/(app)/app/admin/lifetime-deals", "page");
}
