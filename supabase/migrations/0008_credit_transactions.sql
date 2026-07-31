-- Credit ledger (OPTIONAL feature, off by default: appConfig.features.credits).
-- Append-only audit of credit grants/spends. Balance = credits - debits -
-- expired, computed by the helper below. Users read their own history;
-- all writes happen server-side (service role / direct connection).

create table public.credit_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  type text not null check (type in ('credit', 'debit', 'expired')),
  credit_type text not null,
  amount integer not null check (amount > 0),
  payment_id text unique,
  expires_at timestamptz,
  metadata jsonb,
  created_at timestamptz not null default now()
);

create index credit_transactions_user_id_idx
  on public.credit_transactions (user_id);

alter table public.credit_transactions enable row level security;

create policy "read own credit history"
  on public.credit_transactions for select
  to authenticated
  using (auth.uid() = user_id);

-- Balance helper: sum per credit type for one user. SECURITY INVOKER is
-- fine because callers can only read their own rows anyway.
create function public.credit_balance(p_user_id uuid, p_credit_type text)
returns integer
language sql
stable
as $$
  select coalesce(sum(
    case type
      when 'credit' then amount
      else -amount
    end
  ), 0)::integer
  from public.credit_transactions
  where user_id = p_user_id and credit_type = p_credit_type;
$$;
