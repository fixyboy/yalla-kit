-- Hidden plan rows are presentation state, not secrets. Public readers need
-- the hidden flag so they can omit the matching static plan from pricing.
drop policy if exists "public reads visible plan presentations"
  on public.plan_presentations;

create policy "public reads plan presentation state"
  on public.plan_presentations for select
  to anon, authenticated
  using (true);

-- Atomic founder credit adjustment. Only the service role can call this
-- narrow function, and every write records the reason and acting admin.
create or replace function public.admin_adjust_credits(
  p_user_id uuid,
  p_credit_type text,
  p_action text,
  p_amount integer,
  p_reason text,
  p_admin_id uuid,
  p_admin_email text
)
returns table(result text, balance integer, transaction_id uuid)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_balance integer;
  v_transaction_id uuid;
begin
  if p_action not in ('add', 'deduct')
    or p_amount <= 0
    or p_amount > 1000000
    or p_credit_type !~ '^[a-z0-9_]{1,50}$'
    or length(trim(p_reason)) < 3
    or length(trim(p_reason)) > 200 then
    return query select 'invalid'::text, 0, null::uuid;
    return;
  end if;

  -- Lock the profile so simultaneous adjustments for this user serialize.
  perform 1
  from public.profiles
  where user_id = p_user_id
  for update;

  if not found then
    return query select 'user_not_found'::text, 0, null::uuid;
    return;
  end if;

  select coalesce(sum(
    case type when 'credit' then amount else -amount end
  ), 0)::integer
  into v_balance
  from public.credit_transactions
  where user_id = p_user_id and credit_type = p_credit_type;

  if p_action = 'deduct' and v_balance < p_amount then
    return query select 'insufficient'::text, v_balance, null::uuid;
    return;
  end if;

  insert into public.credit_transactions (
    user_id,
    type,
    credit_type,
    amount,
    metadata
  ) values (
    p_user_id,
    case when p_action = 'add' then 'credit' else 'debit' end,
    p_credit_type,
    p_amount,
    jsonb_build_object(
      'reason', trim(p_reason),
      'adminAction', true,
      'adminId', p_admin_id,
      'adminEmail', p_admin_email
    )
  )
  returning id into v_transaction_id;

  v_balance := case
    when p_action = 'add' then v_balance + p_amount
    else v_balance - p_amount
  end;

  return query select 'adjusted'::text, v_balance, v_transaction_id;
end;
$$;

revoke all on function public.admin_adjust_credits(
  uuid, text, text, integer, text, uuid, text
) from public, anon, authenticated;

grant execute on function public.admin_adjust_credits(
  uuid, text, text, integer, text, uuid, text
) to service_role;
