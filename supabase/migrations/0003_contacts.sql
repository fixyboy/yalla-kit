-- Contact form submissions. Insert-only through the anon key;
-- read them in the Supabase dashboard or with service role.

create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  message text not null,
  created_at timestamptz not null default now(),
  read_at timestamptz
);

alter table public.contacts enable row level security;

create policy "anyone can send a message"
  on public.contacts for insert
  to anon, authenticated
  with check (true);
