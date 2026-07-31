import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hasServiceRoleEnv } from "@/lib/env";
import { IMPERSONATION_COOKIE } from "@/lib/auth/impersonation";

/**
 * Deletes the CALLER's account (never someone else's: the target id comes
 * from the session, not the request body). The profiles row cascades via
 * the FK. Requires SUPABASE_SERVICE_ROLE_KEY; returns 501 when missing so
 * the UI can explain what to configure.
 */
export async function POST() {
  // Never allow an impersonated session to destroy the target's account.
  const cookieStore = await cookies();
  if (cookieStore.get(IMPERSONATION_COOKIE)) {
    return NextResponse.json({ error: "impersonating" }, { status: 403 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  if (!hasServiceRoleEnv()) {
    return NextResponse.json({ error: "not-configured" }, { status: 501 });
  }

  const admin = createAdminClient();
  const { error } = await admin.auth.admin.deleteUser(user.id);

  if (error) {
    console.error("delete-account failed", error);
    return NextResponse.json({ error: "delete-failed" }, { status: 500 });
  }

  // Clear the local session cookies; the user no longer exists.
  await supabase.auth.signOut();

  return NextResponse.json({ ok: true });
}
