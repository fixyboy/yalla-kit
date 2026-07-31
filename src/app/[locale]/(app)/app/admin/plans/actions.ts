"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { plans } from "@/config/plans.config";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";

const presentationSchema = z.object({
  planId: z.enum(plans.map((plan) => plan.id) as [string, ...string[]]),
  nameEn: z.string().trim().min(1).max(80),
  nameAr: z.string().trim().min(1).max(80),
  descriptionEn: z.string().trim().max(240),
  descriptionAr: z.string().trim().max(240),
  featuresEn: z.string().max(1600),
  featuresAr: z.string().max(1600),
  highlighted: z.boolean(),
  hidden: z.boolean(),
});

function splitFeatures(value: string) {
  return value
    .split(/\r?\n/)
    .map((feature) => feature.trim())
    .filter(Boolean)
    .slice(0, 12);
}

/** Saves bilingual display state only. Prices and provider ids stay static. */
export async function savePlanPresentation(formData: FormData) {
  const { user } = await requireAdmin();
  const parsed = presentationSchema.safeParse({
    planId: formData.get("planId"),
    nameEn: formData.get("nameEn"),
    nameAr: formData.get("nameAr"),
    descriptionEn: formData.get("descriptionEn"),
    descriptionAr: formData.get("descriptionAr"),
    featuresEn: formData.get("featuresEn"),
    featuresAr: formData.get("featuresAr"),
    highlighted: formData.get("highlighted") === "on",
    hidden: formData.get("hidden") === "on",
  });

  if (!parsed.success) throw new Error("Invalid plan presentation");

  const admin = createAdminClient();
  const { error } = await admin.from("plan_presentations").upsert(
    {
      plan_id: parsed.data.planId,
      name_en: parsed.data.nameEn,
      name_ar: parsed.data.nameAr,
      description_en: parsed.data.descriptionEn,
      description_ar: parsed.data.descriptionAr,
      features_en: splitFeatures(parsed.data.featuresEn),
      features_ar: splitFeatures(parsed.data.featuresAr),
      highlighted: parsed.data.highlighted,
      hidden: parsed.data.hidden,
      updated_by: user.id,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "plan_id" },
  );

  if (error) throw new Error("Failed to save plan presentation");
  revalidatePath("/[locale]/(app)/app/admin/plans", "page");
  revalidatePath("/[locale]/(website)", "layout");
}
