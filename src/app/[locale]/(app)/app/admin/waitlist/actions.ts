"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";

const deleteSchema = z.object({ id: z.uuid() });

export async function deleteWaitlistEntry(formData: FormData) {
  await requireAdmin();
  const parsed = deleteSchema.safeParse({ id: formData.get("id") });
  if (!parsed.success) throw new Error("Invalid waitlist entry");

  const admin = createAdminClient();
  const { error } = await admin
    .from("waitlist")
    .delete()
    .eq("id", parsed.data.id);
  if (error) throw new Error("Failed to delete waitlist entry");

  revalidatePath("/[locale]/(app)/app/admin/waitlist", "page");
}
