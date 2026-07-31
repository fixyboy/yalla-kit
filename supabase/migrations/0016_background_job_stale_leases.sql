-- A worker can disappear after claiming its final attempt. Mark that stale
-- lease terminal before claiming more work so no row remains running forever.
create or replace function public.claim_background_jobs(
  p_worker_id text,
  p_limit integer default 5
)
returns setof public.background_jobs
language sql
security definer
set search_path = public
as $$
  with terminal_stale as (
    update public.background_jobs
    set
      status = 'failed',
      locked_at = null,
      locked_by = null,
      last_error = 'Worker lease expired after final attempt',
      updated_at = now()
    where status = 'running'
      and locked_at < now() - interval '15 minutes'
      and attempts >= max_attempts
    returning id
  ),
  candidates as materialized (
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
      and (select count(*) from terminal_stale) >= 0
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
