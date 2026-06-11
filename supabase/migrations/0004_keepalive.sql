-- Keep-alive table for the free-tier pause workaround.
-- Supabase pauses free projects after 7 days without API activity.
-- /api/health reads this single row through the anon key, and a scheduled
-- ping (see .github/workflows/keepalive.yml and docs/deployment.md) calls
-- that endpoint so the project always sees real REST activity.

create table if not exists public.keepalive (
  id smallint primary key,
  pinged_at timestamptz not null default now()
);

insert into public.keepalive (id) values (1) on conflict (id) do nothing;

alter table public.keepalive enable row level security;

-- Anyone may read the single row (it contains nothing sensitive).
create policy "keepalive is publicly readable"
  on public.keepalive for select
  using (true);

-- Nobody can insert, update, or delete through the API (no policies for
-- those actions), so the table stays a single inert row.
