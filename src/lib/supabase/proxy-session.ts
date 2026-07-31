import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { hasSupabaseEnv, getSupabaseEnv } from "@/lib/env";
import {
  IMPERSONATION_COOKIE,
  isImpersonationBlockedPath,
} from "@/lib/auth/impersonation";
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
  if (PROTECTED_PATH.test(pathname)) {
    const maybeLocale = pathname.split("/")[1];
    const locale = (routing.locales as readonly string[]).includes(maybeLocale)
      ? maybeLocale
      : routing.defaultLocale;

    if (!user) {
      const signInUrl = new URL(`/${locale}/sign-in`, request.url);
      signInUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(signInUrl);
    }

    // Impersonated sessions (admin "sign in as user") stay OUT of account
    // security, money, and admin areas. The cookie grants nothing; forging
    // it only restricts your own session (see lib/auth/impersonation.ts).
    if (
      request.cookies.has(IMPERSONATION_COOKIE) &&
      isImpersonationBlockedPath(pathname)
    ) {
      return NextResponse.redirect(new URL(`/${locale}/app`, request.url));
    }

    // Two-factor enforcement: a user who enrolled 2FA must verify it each
    // session before reaching /app, no matter how they signed in (password,
    // magic link, OAuth). Reads the session locally - no extra network
    // call. Fails open on unexpected errors so a transient hiccup can
    // never lock every user out of the product.
    try {
      const { data: aal } =
        await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (aal?.currentLevel === "aal1" && aal?.nextLevel === "aal2") {
        const mfaUrl = new URL(`/${locale}/mfa`, request.url);
        mfaUrl.searchParams.set("next", pathname);
        return NextResponse.redirect(mfaUrl);
      }
    } catch (error) {
      console.error("[proxy] AAL check failed, allowing through:", error);
    }
  }

  return response;
}
