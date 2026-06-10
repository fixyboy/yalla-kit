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

## Applying migrations

- Tell the user to paste the new file into the Supabase dashboard **SQL Editor** and Run, OR `supabase db push` if the CLI is linked.
- This is human-in-the-loop: STOP and wait for confirmation that it ran successfully.

## Querying from code

- Server: `createClient` from `@/lib/supabase/server` (respects RLS as the signed-in user)
- Always handle the `error` return - Supabase doesn't throw.
- Keep the kit's no-config guarantee: check `hasSupabaseEnv()` before querying in pages that must render without Supabase.

## Privileged writes (plan changes, admin)

Use the service role key (server-only, `SUPABASE_SERVICE_ROLE_KEY`) in dedicated server code - never in anything reachable by user input without authorization checks.
