---
name: supabase-handler
description: Work with Supabase auth, database queries, and protected routes. Use for sign-in flows, user data, sessions, RLS, or anything touching @/lib/supabase.
---

# Supabase Handler

## Clients - pick the right one

| Context | Import | Notes |
|---|---|---|
| Client component | `createClient` from `@/lib/supabase/client` | Browser, anon key |
| Server component / route handler / server action | `createClient` from `@/lib/supabase/server` | `await createClient()` - async because of cookies |
| Proxy | already wired in `src/lib/supabase/proxy-session.ts` | Don't create new clients there |

Never read `process.env` for Supabase keys - `@/lib/env` validates and throws helpful errors.

## Auth flow (already wired)

1. `/{locale}/sign-in` → `signInWithOtp` with `emailRedirectTo: /auth/callback?next=/{locale}/app`
2. `/auth/callback` exchanges the code for a session cookie
3. `src/proxy.ts` refreshes sessions on every request and redirects unauthenticated users off `/{locale}/app/*`

## Getting the current user (server)

```ts
const supabase = await createClient();
const { data: { user } } = await supabase.auth.getUser();
```

Always `getUser()` (validates against the server), never `getSession()` alone for authorization decisions.

## Database

- Create tables via SQL migrations in the Supabase dashboard SQL editor, or the Supabase CLI if installed.
- **Always enable RLS** on new tables and write policies - the anon key is public.
- The kit runs without Supabase configured (`hasSupabaseEnv()` guards); keep that property when adding features - degrade gracefully, don't crash.

## Human-in-the-loop

Dashboard steps (project creation, redirect URLs, SMTP) are the user's job: STOP and point them to `docs/human-setup-checklist.md` with exact instructions when needed.
