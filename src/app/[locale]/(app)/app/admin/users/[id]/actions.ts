"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { getLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import {
  IMPERSONATION_COOKIE,
  IMPERSONATION_MAX_AGE_SECONDS,
  IMPERSONATION_RETURN_COOKIE,
} from "@/lib/auth/impersonation";
import { plans } from "@/config/plans.config";
import { creditTypes } from "@/config/credits.config";

const setPlanSchema = z.object({
  userId: z.uuid(),
  planId: z.enum(plans.map((p) => p.id) as [string, ...string[]]),
});

/** Admin override of a user's plan (e.g. comped accounts, support). */
export async function setUserPlan(formData: FormData) {
  await requireAdmin();

  const parsed = setPlanSchema.safeParse({
    userId: formData.get("userId"),
    planId: formData.get("planId"),
  });
  if (!parsed.success) throw new Error("Invalid input");

  const admin = createAdminClient();
  const { error } = await admin
    .from("profiles")
    .update({ plan_id: parsed.data.planId })
    .eq("user_id", parsed.data.userId);
  if (error) throw new Error("Failed to update plan");

  revalidatePath("/[locale]/(app)/app/admin/users/[id]", "page");
}

const impersonateSchema = z.object({ userId: z.uuid() });

/**
 * "Sign in as this user" for support. Writes the audit row, then swaps
 * this browser's session to the target via a one-time verified link, and
 * stores a one-time return token so "Stop impersonating" restores the
 * admin without re-login. The proxy + requireAdmin restrict what the
 * impersonated session can do (see src/lib/auth/impersonation.ts).
 */
export async function startImpersonation(formData: FormData) {
  const { user: caller } = await requireAdmin();
  if (!caller.email) throw new Error("Admin account has no email");

  const parsed = impersonateSchema.safeParse({
    userId: formData.get("userId"),
  });
  if (!parsed.success) throw new Error("Invalid input");
  if (parsed.data.userId === caller.id) {
    throw new Error("You cannot impersonate yourself");
  }

  const admin = createAdminClient();
  const { data: target, error: targetError } =
    await admin.auth.admin.getUserById(parsed.data.userId);
  if (targetError || !target?.user?.email) {
    throw new Error("Target user not found");
  }

  // Audit FIRST: if anything below fails, the attempt is still recorded.
  const { error: auditError } = await admin.from("impersonation_log").insert({
    admin_user_id: caller.id,
    target_user_id: parsed.data.userId,
  });
  if (auditError) throw new Error("Failed to write the audit log");

  // One-time login tokens: one to return as the admin later, one to
  // become the target now. generateLink does NOT send any email.
  const { data: returnLink, error: returnError } =
    await admin.auth.admin.generateLink({
      type: "magiclink",
      email: caller.email,
    });
  if (returnError || !returnLink?.properties?.hashed_token) {
    throw new Error("Failed to prepare the return session");
  }

  const { data: targetLink, error: linkError } =
    await admin.auth.admin.generateLink({
      type: "magiclink",
      email: target.user.email,
    });
  if (linkError || !targetLink?.properties?.hashed_token) {
    throw new Error("Failed to prepare the impersonated session");
  }

  // Become the target: verifying the token replaces this browser's
  // session cookies with the target user's session.
  const supabase = await createClient();
  const { error: verifyError } = await supabase.auth.verifyOtp({
    type: "email",
    token_hash: targetLink.properties.hashed_token,
  });
  if (verifyError) throw new Error("Failed to start the impersonated session");

  const cookieStore = await cookies();
  const cookieOptions = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    maxAge: IMPERSONATION_MAX_AGE_SECONDS,
    path: "/",
  };
  cookieStore.set(
    IMPERSONATION_COOKIE,
    JSON.stringify({ adminEmail: caller.email, targetEmail: target.user.email }),
    cookieOptions,
  );
  cookieStore.set(
    IMPERSONATION_RETURN_COOKIE,
    returnLink.properties.hashed_token,
    cookieOptions,
  );

  const locale = await getLocale();
  redirect(`/${locale}/app`);
}

const resetMfaSchema = z.object({ userId: z.uuid() });

/**
 * Support lifeline: removes ALL of a user's 2FA factors so someone who
 * lost their authenticator can sign in again (first factor only). Deleting
 * a verified factor also logs the user out of every active session.
 */
export async function resetUserMfa(formData: FormData) {
  await requireAdmin();

  const parsed = resetMfaSchema.safeParse({ userId: formData.get("userId") });
  if (!parsed.success) throw new Error("Invalid input");

  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.mfa.listFactors({
    userId: parsed.data.userId,
  });
  if (error) throw new Error("Failed to list factors");

  for (const factor of data?.factors ?? []) {
    const { error: deleteError } = await admin.auth.admin.mfa.deleteFactor({
      id: factor.id,
      userId: parsed.data.userId,
    });
    if (deleteError) throw new Error("Failed to remove a factor");
  }

  revalidatePath("/[locale]/(app)/app/admin/users/[id]", "page");
}

const toggleAdminSchema = z.object({
  userId: z.uuid(),
  makeAdmin: z.enum(["true", "false"]),
});

export async function setUserAdmin(formData: FormData) {
  const { user: caller } = await requireAdmin();

  const parsed = toggleAdminSchema.safeParse({
    userId: formData.get("userId"),
    makeAdmin: formData.get("makeAdmin"),
  });
  if (!parsed.success) throw new Error("Invalid input");

  // An admin cannot demote themselves: prevents locking everyone out.
  if (parsed.data.userId === caller.id && parsed.data.makeAdmin === "false") {
    throw new Error("You cannot remove your own admin access");
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from("profiles")
    .update({ is_admin: parsed.data.makeAdmin === "true" })
    .eq("user_id", parsed.data.userId);
  if (error) throw new Error("Failed to update admin flag");

  revalidatePath("/[locale]/(app)/app/admin/users/[id]", "page");
}

const adjustCreditsSchema = z.object({
  userId: z.uuid(),
  action: z.enum(["add", "deduct"]),
  creditType: z.enum(creditTypes),
  amount: z.coerce.number().int().min(1).max(1000000),
  reason: z.string().trim().min(3).max(200),
});

/** Atomic founder adjustment with an immutable reason in ledger metadata. */
export async function adjustUserCredits(formData: FormData) {
  const { user: caller } = await requireAdmin();
  const parsed = adjustCreditsSchema.safeParse({
    userId: formData.get("userId"),
    action: formData.get("action"),
    creditType: formData.get("creditType"),
    amount: formData.get("amount"),
    reason: formData.get("reason"),
  });
  if (!parsed.success) throw new Error("Invalid credit adjustment");

  const admin = createAdminClient();
  const { data, error } = await admin.rpc("admin_adjust_credits", {
    p_user_id: parsed.data.userId,
    p_credit_type: parsed.data.creditType,
    p_action: parsed.data.action,
    p_amount: parsed.data.amount,
    p_reason: parsed.data.reason,
    p_admin_id: caller.id,
    p_admin_email: caller.email ?? "",
  });

  if (error || !data?.[0]) throw new Error("Failed to adjust credits");
  const result = (data[0] as { result?: string }).result;
  if (result === "insufficient") throw new Error("Insufficient credits");
  if (result !== "adjusted") throw new Error("Credit adjustment was refused");

  revalidatePath("/[locale]/(app)/app/admin/users/[id]", "page");
}

const deleteUserSchema = z.object({
  id: z.uuid(),
  confirmation: z.string().trim().email(),
});

/** Permanently deletes a target only after an exact email confirmation. */
export async function deleteUser(formData: FormData) {
  const { user: caller } = await requireAdmin();
  const parsed = deleteUserSchema.safeParse({
    id: formData.get("id"),
    confirmation: formData.get("confirmation"),
  });
  if (!parsed.success) throw new Error("Invalid deletion confirmation");
  if (parsed.data.id === caller.id) throw new Error("Cannot delete yourself");

  const admin = createAdminClient();
  const { data: target, error: targetError } =
    await admin.auth.admin.getUserById(parsed.data.id);
  const targetEmail = target?.user?.email;
  if (targetError || !targetEmail) throw new Error("User not found");
  if (targetEmail.toLowerCase() !== parsed.data.confirmation.toLowerCase()) {
    throw new Error("Deletion confirmation does not match");
  }

  const { error } = await admin.auth.admin.deleteUser(parsed.data.id);
  if (error) throw new Error("Failed to delete user");

  const locale = await getLocale();
  redirect(`/${locale}/app/admin/users`);
}
