-- Founder/admin access: lets the site owner see their own business data
-- (waitlist signups, contact messages) from the in-app dashboard.
--
-- After your FIRST sign-in, make yourself the owner by running this one
-- line in the Supabase SQL Editor (replace the email with yours):
--
--   update public.profiles set is_admin = true
--   where user_id = (select id from auth.users where email = 'you@example.com');

alter table public.profiles
  add column is_admin boolean not null default false;

-- Note: authenticated users hold column-level UPDATE grants on
-- (full_name, locale) only (see 0001), so nobody can flip their own
-- is_admin through the API. It changes via SQL Editor / service role only.

-- Admins may read the waitlist and contact messages. The subquery runs
-- under the profiles RLS policy "read own profile", which is exactly the
-- row it needs.
create policy "admins read waitlist"
  on public.waitlist for select
  to authenticated
  using (
    exists (
      select 1 from public.profiles
      where user_id = auth.uid() and is_admin
    )
  );

create policy "admins read contacts"
  on public.contacts for select
  to authenticated
  using (
    exists (
      select 1 from public.profiles
      where user_id = auth.uid() and is_admin
    )
  );
