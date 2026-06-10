import createIntlMiddleware from "next-intl/middleware";
import type { NextRequest } from "next/server";
import { routing } from "@/i18n/routing";
import { updateSession } from "@/lib/supabase/proxy-session";

const handleI18n = createIntlMiddleware(routing);

/**
 * Next.js 16 proxy (formerly middleware). Order matters:
 * 1. next-intl resolves the locale and sets the redirect/rewrite response.
 * 2. Supabase refreshes the auth session and guards /{locale}/app routes.
 */
export default async function proxy(request: NextRequest) {
  const response = handleI18n(request);
  return updateSession(request, response);
}

export const config = {
  // Skip API routes, the auth callback, Next internals, and static files.
  matcher: ["/((?!api|auth|_next|_vercel|.*\\..*).*)"],
};
