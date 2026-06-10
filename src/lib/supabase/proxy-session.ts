import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { hasSupabaseEnv, getSupabaseEnv } from "@/lib/env";
import { routing } from "@/i18n/routing";

const PROTECTED_PATH = /^\/[a-zA-Z-]+\/app(?:\/|$)/;

/**
 * Refreshes the Supabase session cookie on every request and redirects
 * unauthenticated users away from protected routes (/{locale}/app/...).
 * No-ops gracefully when Supabase env vars are not set yet, so the kit
 * runs out of the box before any external service is configured.
 */
export async function updateSession(
  request: NextRequest,
  response: NextResponse,
): Promise<NextResponse> {
  if (!hasSupabaseEnv()) {
    return response;
  }

  const { url, anonKey } = getSupabaseEnv();
  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  // Always call getUser() here - it refreshes expired tokens.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;
  if (!user && PROTECTED_PATH.test(pathname)) {
    const maybeLocale = pathname.split("/")[1];
    const locale = (routing.locales as readonly string[]).includes(maybeLocale)
      ? maybeLocale
      : routing.defaultLocale;
    const signInUrl = new URL(`/${locale}/sign-in`, request.url);
    signInUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(signInUrl);
  }

  return response;
}
