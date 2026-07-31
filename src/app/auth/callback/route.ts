import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { routing } from "@/i18n/routing";
import { appConfig, type Locale } from "@/config/app.config";
import { sendWelcomeEmail } from "@/lib/email/welcome";

/**
 * Supabase auth callback: exchanges the one-time code from the magic-link
 * email for a session cookie, then redirects to `next` (defaults to the
 * localized dashboard). On the FIRST sign-in ever (profiles.welcomed_at is
 * null) it fires the one-time welcome email.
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
      void maybeSendWelcome(supabase, next);
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(
    `${origin}/${routing.defaultLocale}/sign-in?error=callback`,
  );
}

/**
 * First sign-in only: mark the profile as welcomed, then email. The update
 * runs as the user (0009 grants welcomed_at) and doubles as the idempotency
 * guard: `is null` matches at most once, so two concurrent callbacks cannot
 * both send. Failures are logged and swallowed; sign-in must never break.
 */
async function maybeSendWelcome(
  supabase: Awaited<ReturnType<typeof createClient>>,
  next: string,
) {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user?.email) return;

    const { data: claimed } = await supabase
      .from("profiles")
      .update({ welcomed_at: new Date().toISOString() })
      .eq("user_id", user.id)
      .is("welcomed_at", null)
      .select("user_id");

    if (!claimed || claimed.length === 0) return; // already welcomed

    // Locale preference: the path they are heading to, then the default.
    const pathLocale = next.split("/")[1];
    const locale = (appConfig.i18n.locales as readonly string[]).includes(
      pathLocale,
    )
      ? (pathLocale as Locale)
      : appConfig.i18n.defaultLocale;

    await sendWelcomeEmail({ to: user.email, locale });
  } catch (error) {
    console.error("[auth/callback] welcome email skipped:", error);
  }
}
