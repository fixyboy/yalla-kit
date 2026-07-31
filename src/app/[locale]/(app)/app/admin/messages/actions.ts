"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";

const schema = z.object({
  id: z.uuid(),
  read: z.enum(["true", "false"]),
});

/** Toggle a contact message's read state. */
export async function setMessageRead(formData: FormData) {
  await requireAdmin();

  const parsed = schema.safeParse({
    id: formData.get("id"),
    read: formData.get("read"),
  });
  if (!parsed.success) throw new Error("Invalid input");

  // RLS only grants admins SELECT on contacts (0005); writes go through
  // the service role.
  const admin = createAdminClient();
  const { error } = await admin
    .from("contacts")
    .update({
      read_at: parsed.data.read === "true" ? new Date().toISOString() : null,
    })
    .eq("id", parsed.data.id);
  if (error) throw new Error("Failed to update message");

  revalidatePath("/[locale]/(app)/app/admin/messages", "page");
}

const deleteSchema = z.object({ id: z.uuid() });

export async function deleteMessage(formData: FormData) {
  await requireAdmin();
  const parsed = deleteSchema.safeParse({ id: formData.get("id") });
  if (!parsed.success) throw new Error("Invalid message");

  const admin = createAdminClient();
  const { error } = await admin
    .from("contacts")
    .delete()
    .eq("id", parsed.data.id);
  if (error) throw new Error("Failed to delete message");

  revalidatePath("/[locale]/(app)/app/admin/messages", "page");
}
