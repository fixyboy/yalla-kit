-- Provider-neutral product operations added during the parity expansion.
-- Payment provider implementations remain Stripe and Polar only.

-- Optional bilingual presentation overrides for the plan ids that remain
-- defined in src/config/plans.config.ts. Empty rows mean the message files
-- and static config stay authoritative.
create table public.plan_presentations (
  plan_id text primary key,
  name_en text not null,
  name_ar text not null,
  description_en text not null default '',
  description_ar text not null default '',
  features_en jsonb not null default '[]'::jsonb,
  features_ar jsonb not null default '[]'::jsonb,
  highlighted boolean not null default false,
  hidden boolean not null default false,
  updated_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint plan_features_en_array check (jsonb_typeof(features_en) = 'array'),
  constraint plan_features_ar_array check (jsonb_typeof(features_ar) = 'array')
);

alter table public.plan_presentations enable row level security;

create policy "public reads visible plan presentations"
  on public.plan_presentations for select
  to anon, authenticated
  using (not hidden);

-- Lifetime-deal codes are private. Admin code uses the service role, and
-- customers redeem through the narrow security-definer function below.
create table public.lifetime_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  plan_id text not null,
  max_redemptions integer not null default 1 check (max_redemptions > 0),
  redemption_count integer not null default 0 check (redemption_count >= 0),
  expires_at timestamptz,
  disabled_at timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint lifetime_code_uppercase check (code = upper(code)),
  constraint lifetime_code_capacity check (redemption_count <= max_redemptions)
);

create index lifetime_codes_status_idx
  on public.lifetime_codes (disabled_at, expires_at, created_at desc);

alter table public.lifetime_codes enable row level security;

create table public.lifetime_redemptions (
  id uuid primary key default gen_random_uuid(),
  code_id uuid not null references public.lifetime_codes (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  previous_plan_id text,
  granted_plan_id text not null,
  redeemed_at timestamptz not null default now(),
  unique (code_id, user_id)
);

create index lifetime_redemptions_user_idx
  on public.lifetime_redemptions (user_id, redeemed_at desc);

alter table public.lifetime_redemptions enable row level security;

create or replace function public.redeem_lifetime_code(p_code text)
returns table(result text, granted_plan_id text, redemption_count integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_code public.lifetime_codes%rowtype;
  v_previous_plan text;
  v_inserted uuid;
begin
  if v_user_id is null then
    return query select 'unauthorized'::text, null::text, 0;
    return;
  end if;

  select * into v_code
  from public.lifetime_codes
  where code = upper(trim(p_code))
  for update;

  if not found then
    return query select 'invalid'::text, null::text, 0;
    return;
  end if;

  if v_code.disabled_at is not null then
    return query select 'disabled'::text, null::text, v_code.redemption_count;
    return;
  end if;

  if v_code.expires_at is not null and v_code.expires_at <= now() then
    return query select 'expired'::text, null::text, v_code.redemption_count;
    return;
  end if;

  if v_code.redemption_count >= v_code.max_redemptions then
    return query select 'used'::text, null::text, v_code.redemption_count;
    return;
  end if;

  select plan_id into v_previous_plan
  from public.profiles
  where user_id = v_user_id;

  insert into public.lifetime_redemptions (
    code_id,
    user_id,
    previous_plan_id,
    granted_plan_id
  ) values (
    v_code.id,
    v_user_id,
    v_previous_plan,
    v_code.plan_id
  )
  on conflict (code_id, user_id) do nothing
  returning id into v_inserted;

  if v_inserted is null then
    return query select 'already_redeemed'::text, v_code.plan_id, v_code.redemption_count;
    return;
  end if;

  update public.lifetime_codes
  set redemption_count = lifetime_codes.redemption_count + 1
  where id = v_code.id
  returning lifetime_codes.redemption_count into v_code.redemption_count;

  update public.profiles
  set plan_id = v_code.plan_id
  where user_id = v_user_id;

  return query select 'redeemed'::text, v_code.plan_id, v_code.redemption_count;
end;
$$;

revoke all on function public.redeem_lifetime_code(text) from public;
grant execute on function public.redeem_lifetime_code(text) to authenticated;

-- A small database-backed queue for optional work that can be retried by a
-- protected cron route. No browser role can read or mutate these rows.
create table public.background_jobs (
  id uuid primary key default gen_random_uuid(),
  job_type text not null,
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'queued'
    check (status in ('queued', 'running', 'completed', 'failed')),
  attempts integer not null default 0 check (attempts >= 0),
  max_attempts integer not null default 3 check (max_attempts > 0),
  run_after timestamptz not null default now(),
  locked_at timestamptz,
  locked_by text,
  last_error text,
  dedupe_key text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz
);

create index background_jobs_ready_idx
  on public.background_jobs (status, run_after, created_at);

alter table public.background_jobs enable row level security;

-- Reusable private uploads bucket. Each user owns one top-level folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'uploads',
  'uploads',
  false,
  10485760,
  array[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'application/pdf',
    'text/plain',
    'text/csv'
  ]
)
on conflict (id) do nothing;

create policy "users read own uploads"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'uploads'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "users create own uploads"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'uploads'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "users replace own uploads"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'uploads'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "users delete own uploads"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'uploads'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Optional enrichment fields for lead capture, nullable so existing forms
-- keep working untouched.
alter table public.waitlist add column twitter_account text;
alter table public.contacts add column company text;
