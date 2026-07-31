import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hasServiceRoleEnv, hasSupabaseEnv } from "@/lib/env";
import {
  IMPERSONATION_COOKIE,
  IMPERSONATION_RETURN_COOKIE,
} from "@/lib/auth/impersonation";

/**
 * Ends an impersonation session: restores the admin from the one-time
 * return token, closes the audit row, and clears the cookies. If the
 * return token is gone or expired, it signs out instead - never leaves
 * the browser half-impersonated. Responds with where to go next.
 */
export async function POST() {
  if (!hasSupabaseEnv()) {
    return NextResponse.json({ error: "not-configured" }, { status: 503 });
  }

  const cookieStore = await cookies();
  const returnToken = cookieStore.get(IMPERSONATION_RETURN_COOKIE)?.value;

  // Whatever happens next, the impersonation state ends here.
  cookieStore.delete(IMPERSONATION_COOKIE);
  cookieStore.delete(IMPERSONATION_RETURN_COOKIE);

  const supabase = await createClient();

  let restored = false;
  if (returnToken) {
    const { error } = await supabase.auth.verifyOtp({
      type: "email",
      token_hash: returnToken,
    });
    restored = !error;
  }

  if (!restored) {
    await supabase.auth.signOut();
    return NextResponse.json({ ok: true, redirectTo: "/sign-in" });
  }

  // Close the audit row (best effort; the log keeps started_at either way).
  if (hasServiceRoleEnv()) {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const admin = createAdminClient();
        await admin
          .from("impersonation_log")
          .update({ ended_at: new Date().toISOString() })
          .eq("admin_user_id", user.id)
          .is("ended_at", null);
      }
    } catch (error) {
      console.error("impersonation_log close failed:", error);
    }
  }

  return NextResponse.json({ ok: true, redirectTo: "/app/admin/users" });
}
