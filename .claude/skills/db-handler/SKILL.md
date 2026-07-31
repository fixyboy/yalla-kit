---
name: db-handler
description: Create or modify database tables, migrations, and Row Level Security policies. Use for any schema change, new table, or data-model work.
---

# Database Handler

Schema lives in `supabase/migrations/*.sql` - numbered, append-only files. Never edit an already-applied migration; add a new one.

## Conventions

1. **Numbered files**: `000N_short_name.sql`, applied in order.
2. **ALWAYS enable RLS** on every table and write explicit policies - the anon key is public. A table without RLS is a data breach.
3. **Insert-only public tables** (waitlist, contacts): policy allows `insert` for `anon, authenticated`, no select policy → readable only from the dashboard/service role.
4. **User-owned tables**: follow the `profiles` pattern (0001) - `auth.uid() = user_id` for select/update, column-level grants to block users from editing privileged columns (like `plan_id`).
5. **Auto-provisioning**: the `on_auth_user_created` trigger creates a profile per signup. Extend `handle_new_user()` if new per-user rows are needed.
6. **Mirror every migration in Drizzle**: `src/db/schema/*.ts` hand-mirrors the SQL (one file per table, exported from `index.ts`). SQL is the single source of truth; NEVER run `drizzle-kit generate`/`push`. When a migration adds or alters a table, update its schema file in the same change.

## Applying migrations

- Tell the user to paste the new file into the Supabase dashboard **SQL Editor** and Run, OR `supabase db push` if the CLI is linked.
- This is human-in-the-loop: STOP and wait for confirmation that it ran successfully.

## Querying from code

Three clients; pick by trust level:

- **User context (default)**: `createClient` from `@/lib/supabase/server` - respects RLS as the signed-in user. Always handle the `error` return; Supabase doesn't throw.
- **Admin operations**: `createAdminClient` from `@/lib/supabase/admin` - service role, bypasses RLS, server-only. Only in code paths that verified the caller first (`requireAdmin()` from `@/lib/auth/require-admin`).
- **Webhooks / background work**: Drizzle via `getDb()` from `@/db` - typed queries over the direct connection (`DATABASE_URL`), bypasses RLS, server-only. Works with Supabase's pooler (default, postgres.js) OR a Neon URL (auto-detected, serverless HTTP driver; force with `DATABASE_DRIVER`). Auth/profiles/RLS always stay in Supabase.

Keep the kit's no-config guarantee: check `hasSupabaseEnv()` / `hasServiceRoleEnv()` / `hasDatabaseEnv()` before querying in pages that must render without configuration.
