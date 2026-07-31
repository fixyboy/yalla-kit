---
name: auth-handler
description: Work with authentication and authorization - sign-in methods (magic link, password, Google, GitHub), password reset, account settings, protected routes, and the admin panel gate. Use for any login, session, or access-control task.
---

# Auth Handler

Supabase Auth end to end. Magic link is the featured method; password and
OAuth sit beside it, all behind `appConfig.auth` flags.

## The map

| Piece | Where |
|---|---|
| Feature flags (`googleEnabled`, `githubEnabled`, `passwordEnabled`) | `src/config/app.config.ts` |
| Sign-in (magic link + password tabs) | `src/app/[locale]/(auth)/sign-in/` |
| Sign-up, forgot-password, reset-password | `src/app/[locale]/(auth)/{sign-up,forgot-password,reset-password}/` |
| Shared OAuth buttons (Google, GitHub) | `src/app/[locale]/(auth)/oauth-buttons.tsx` |
| Code-for-session exchange + open-redirect guard | `src/app/auth/callback/route.ts` |
| Session refresh + `/app` route guard | `src/proxy.ts` → `src/lib/supabase/proxy-session.ts` |
| Clients: browser / server / service-role | `src/lib/supabase/{client,server,admin}.ts` |
| Admin gate (404 for non-admins) | `src/lib/auth/require-admin.ts` |
| Account settings (name, email, password, identities, delete) | `src/app/[locale]/(app)/app/settings/` |
| Two-factor auth: enroll/disable UI | `src/app/[locale]/(app)/app/settings/two-factor.tsx` |
| Two-factor challenge at sign-in | `src/app/[locale]/(auth)/mfa/` |
| Two-factor enforcement (AAL2 gate on /app) | `src/lib/supabase/proxy-session.ts` |
| Admin 2FA reset (lost device recovery) | admin user detail page + `resetUserMfa` action |
| Impersonation (start action, stop route, cookie contract, path blocks) | `src/lib/auth/impersonation.ts` + admin user page + `/api/admin/stop-impersonation` |
| Account deletion API (service role) | `src/app/api/app/delete-account/route.ts` |
| Human setup (OAuth apps, service key) | `docs/human-setup-checklist.md` §1.5, §3, §5 |

## Rules

1. **Flags gate UI, Supabase gates reality.** Turning `googleEnabled` on only
   shows the button; the provider must be configured in the Supabase
   dashboard first (checklist §5). Flip flags only after the user confirms.
2. **Every redirect goes through `/auth/callback?next=...`** and `next` must
   be a same-site relative path; the callback already validates this. Never
   add a redirect that trusts a raw query param.
3. **Protected pages live in `(app)/app/`** - the proxy guards them. Admin
   pages ALSO call `requireAdmin()` at the top (defense in depth; returns 404
   so the area stays invisible). Admin server actions call it again.
4. **Admin is `profiles.is_admin`**, set via SQL Editor or the admin panel;
   users cannot flip it themselves (column-level grants, migration 0001/0005).
5. **The service-role client (`admin.ts`) never touches a request-controlled
   code path without an authorization check first.** Pattern: `requireAdmin()`
   or session-derived ids only (see delete-account: target id comes from the
   session, never the body).
6. **Graceful degradation**: every auth surface must render when Supabase env
   is missing (`hasSupabaseEnv()` false) and show the not-configured notice.
7. Passwords: minimum 8 characters (mirrors Supabase default). Password
   updates go through `supabase.auth.updateUser({ password })` on the
   client session; there is no server route holding passwords.
8. For Supabase API specifics (SSR cookies, getUser vs getClaims, PKCE),
   prefer the vendored official `supabase` skill; THIS skill stays
   authoritative for where things live in this repo.
9. Two-factor auth (TOTP) is PER-USER and optional; `appConfig.auth.
   mfaEnabled` only hides the UI. Enforcement is the proxy's AAL check:
   currentLevel aal1 + nextLevel aal2 → redirect to /mfa. Never remove
   that check while keeping the enrollment UI (2FA would become
   decorative). Supabase TOTP has no recovery codes: the admin panel's
   "Reset 2FA" (service role deleteFactor, signs the user out everywhere)
   is the recovery path; docs/when-things-break.md §6 explains it to
   founders. Page-level only: /api routes are not AAL-gated.
10. Impersonation is a support tool with a strict contract: audited on
    start (impersonation_log), marker cookie restricts the session
    (proxy blocks settings/billing/credits/admin; requireAdmin refuses;
    delete-account and checkout/portal routes 403), return token is
    one-time and expires in an hour. When adding a new sensitive route,
    add the IMPERSONATION_COOKIE check; when adding a new sensitive /app
    area, add its segment to BLOCKED_APP_SEGMENTS in impersonation.ts.
