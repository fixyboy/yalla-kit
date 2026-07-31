import "server-only";

import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseEnv } from "@/lib/env";
import { IMPERSONATION_COOKIE } from "@/lib/auth/impersonation";

/**
 * Defense in depth for /app/admin: the proxy only checks that a session
 * exists; every admin page AND server action calls this to verify
 * profiles.is_admin (readable for the own row under RLS). Non-admins get
 * a 404, not a 403, so the area does not advertise its existence.
 * Impersonated sessions are refused outright, even when the impersonated
 * user is themselves an admin.
 */
export async function requireAdmin() {
  if (!hasSupabaseEnv()) notFound();

  const cookieStore = await cookies();
  if (cookieStore.get(IMPERSONATION_COOKIE)) notFound();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) notFound();

  const { data: profile } = await supabase
    .from("profiles")
    .select("is_admin")
    .eq("user_id", user.id)
    .maybeSingle();

  if (profile?.is_admin !== true) notFound();

  return { user };
}
