-- Claims ready jobs atomically across concurrent workers. Stale running
-- jobs are reclaimed after 15 minutes, and browser roles cannot execute it.
create or replace function public.claim_background_jobs(
  p_worker_id text,
  p_limit integer default 5
)
returns setof public.background_jobs
language sql
security definer
set search_path = public
as $$
  with candidates as materialized (
    select id
    from public.background_jobs
    where attempts < max_attempts
      and (
        (status = 'queued' and run_after <= now())
        or (
          status = 'running'
          and locked_at < now() - interval '15 minutes'
        )
      )
    order by run_after, created_at
    for update skip locked
    limit least(greatest(p_limit, 1), 25)
  )
  update public.background_jobs as job
  set
    status = 'running',
    attempts = job.attempts + 1,
    locked_at = now(),
    locked_by = p_worker_id,
    updated_at = now()
  from candidates
  where job.id = candidates.id
  returning job.*;
$$;

revoke all on function public.claim_background_jobs(text, integer)
  from public, anon, authenticated;
grant execute on function public.claim_background_jobs(text, integer)
  to service_role;
