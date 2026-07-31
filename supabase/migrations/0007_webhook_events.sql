-- Webhook event log: makes payment webhooks idempotent. The unique
-- (provider, event_id) pair rejects replays; the payload is kept for
-- debugging. Service-role access only: no policies at all.

create table public.webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  event_id text not null,
  event_type text not null,
  payload jsonb,
  processed_at timestamptz,
  received_at timestamptz not null default now(),
  unique (provider, event_id)
);

alter table public.webhook_events enable row level security;

-- Intentionally no policies: anon and authenticated roles cannot touch
-- this table. Webhooks write through the service role / direct connection.
