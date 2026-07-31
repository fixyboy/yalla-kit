-- Subscriptions: one row per provider subscription, written EXCLUSIVELY by
-- payment webhooks through the service role / direct connection (Drizzle).
-- Users can read their own row (billing page); nobody writes via the API.

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  provider text not null check (provider in ('stripe', 'polar')),
  customer_id text not null,
  subscription_id text not null,
  price_id text,
  plan_id text not null,
  status text not null,
  interval text check (interval in ('monthly', 'yearly')),
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider, subscription_id)
);

create index subscriptions_user_id_idx on public.subscriptions (user_id);

alter table public.subscriptions enable row level security;

create policy "read own subscription"
  on public.subscriptions for select
  to authenticated
  using (auth.uid() = user_id);

-- No insert/update/delete policies: webhooks write with the service role,
-- which bypasses RLS.
