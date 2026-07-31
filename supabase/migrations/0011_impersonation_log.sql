-- Audit trail for admin impersonation ("sign in as user" support tool).
-- Every impersonation writes a row on start and closes it on stop.
-- Service-role access only: no policies at all, like webhook_events.

create table public.impersonation_log (
  id uuid primary key default gen_random_uuid(),
  admin_user_id uuid not null references auth.users (id) on delete cascade,
  target_user_id uuid not null references auth.users (id) on delete cascade,
  started_at timestamptz not null default now(),
  ended_at timestamptz
);

create index impersonation_log_admin_idx
  on public.impersonation_log (admin_user_id, started_at desc);

alter table public.impersonation_log enable row level security;

-- Intentionally no policies: anon and authenticated roles cannot read or
-- write this table. The admin panel writes through the service role.
