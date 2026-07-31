-- Keep a searchable copy of the auth email in the user's own profile.
-- It is not user-editable and stays synchronized from auth.users.
alter table public.profiles add column email text;

update public.profiles as profile
set email = auth_user.email
from auth.users as auth_user
where profile.user_id = auth_user.id;

create index profiles_created_at_idx
  on public.profiles (created_at desc);
create index waitlist_created_at_idx
  on public.waitlist (created_at desc);
create index contacts_created_at_idx
  on public.contacts (created_at desc);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (user_id, email)
  values (new.id, new.email);
  return new;
end;
$$;

create or replace function public.sync_profile_email()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.profiles
  set email = new.email
  where user_id = new.id;
  return new;
end;
$$;

create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row
  when (old.email is distinct from new.email)
  execute function public.sync_profile_email();
