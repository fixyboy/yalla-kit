import "server-only";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { getServiceRoleEnv } from "@/lib/env";

/**
 * Service-role Supabase client: BYPASSES Row Level Security and can call
 * auth.admin APIs. Server-only by construction (the "server-only" import
 * makes any client-bundle usage a build error). Use it exclusively in
 * route handlers and server code that already verified the caller
 * (see src/lib/auth/require-admin.ts), never with user-provided filters
 * you have not validated.
 */
export function createAdminClient() {
  const { url, serviceRoleKey } = getServiceRoleEnv();
  return createSupabaseClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
