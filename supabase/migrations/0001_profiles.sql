-- Profiles: one row per auth user, created automatically on signup.
-- Holds app-level user data (plan, locale, name) - auth.users stays untouched.

create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  locale text not null default 'ar',
  plan_id text not null default 'free',
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "read own profile"
  on public.profiles for select
  using (auth.uid() = user_id);

create policy "update own profile"
  on public.profiles for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Users may edit their name/locale but NOT their own plan_id.
-- plan_id changes happen server-side only (service role / payment webhooks).
revoke update on public.profiles from authenticated;
grant update (full_name, locale) on public.profiles to authenticated;

-- Auto-create a profile when a user signs up.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (user_id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
