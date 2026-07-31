/**
 * Admin impersonation ("sign in as user"): shared constants and pure
 * helpers. The flow lives in three places:
 *
 *  - start: server action on the admin user page (writes the audit row,
 *    swaps the session to the target via a one-time verified link, and
 *    sets the cookies below)
 *  - stop: /api/admin/stop-impersonation (restores the admin session
 *    from the one-time return token, closes the audit row)
 *  - enforcement: src/lib/supabase/proxy-session.ts blocks the sensitive
 *    /app areas below while impersonating; requireAdmin() and dangerous
 *    API routes independently refuse impersonated sessions
 *
 * Security model: the marker cookie grants NOTHING (forging it only
 * restricts your own session further); the return cookie holds a
 * one-time, short-lived login token for the admin and is httpOnly.
 */

/** Display marker + restriction flag. JSON: { adminEmail, targetEmail }. */
export const IMPERSONATION_COOKIE = "yk-impersonation";

/** One-time return token that restores the admin's session on stop. */
export const IMPERSONATION_RETURN_COOKIE = "yk-impersonation-return";

/** Impersonation sessions auto-expire with their cookies after an hour. */
export const IMPERSONATION_MAX_AGE_SECONDS = 60 * 60;

export interface ImpersonationMarker {
  adminEmail: string;
  targetEmail: string;
}

export function parseImpersonationMarker(
  value: string | undefined,
): ImpersonationMarker | null {
  if (!value) return null;
  try {
    const parsed = JSON.parse(value) as Partial<ImpersonationMarker>;
    if (
      typeof parsed.adminEmail === "string" &&
      typeof parsed.targetEmail === "string"
    ) {
      return { adminEmail: parsed.adminEmail, targetEmail: parsed.targetEmail };
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * App areas an impersonated session may NOT touch: account security and
 * anything that moves money or grants privileges. Pathname arrives
 * locale-prefixed (e.g. /ar/app/settings).
 */
const BLOCKED_APP_SEGMENTS = [
  "settings",
  "billing",
  "credits",
  "lifetime",
  "admin",
];

export function isImpersonationBlockedPath(pathname: string): boolean {
  const match = pathname.match(/^\/[a-zA-Z-]+\/app\/([^/]+)/);
  if (!match) return false;
  return BLOCKED_APP_SEGMENTS.includes(match[1]);
}
