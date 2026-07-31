-- Profile extras: avatar and welcome-email tracking.
-- avatar_url points into the public "avatars" storage bucket (0010).
-- welcomed_at marks that the one-time welcome email was sent; users may
-- set it on their own row (worst case they suppress their own welcome).

alter table public.profiles
  add column avatar_url text,
  add column welcomed_at timestamptz;

-- Extend the self-service column list from 0001 (plan_id stays locked).
grant update (full_name, locale, avatar_url, welcomed_at)
  on public.profiles to authenticated;
