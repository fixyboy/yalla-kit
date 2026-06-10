-- Pre-launch waitlist. Anyone can join; nobody can read it through the
-- anon key (view entries in the Supabase dashboard or with service role).

create table public.waitlist (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  name text,
  created_at timestamptz not null default now()
);

alter table public.waitlist enable row level security;

create policy "anyone can join waitlist"
  on public.waitlist for insert
  to anon, authenticated
  with check (true);
