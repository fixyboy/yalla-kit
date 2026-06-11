import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { routing } from "@/i18n/routing";

/**
 * Supabase auth callback: exchanges the one-time code from the magic-link
 * email for a session cookie, then redirects to `next` (defaults to the
 * localized dashboard).
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  // Only allow same-site relative paths: must start with exactly one "/".
  // "//evil.com" or "/\evil.com" would be treated as protocol-relative
  // URLs by the browser and turn this into an open redirect.
  const rawNext = searchParams.get("next");
  const next =
    rawNext && /^\/(?![/\\])/.test(rawNext)
      ? rawNext
      : `/${routing.defaultLocale}/app`;

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(
    `${origin}/${routing.defaultLocale}/sign-in?error=callback`,
  );
}
