-- Members' emails, so owners can see who is in a workspace. Copied from the
-- account on every insert or update, so nobody can set someone else's email
-- by hand. Readable by members of the same workspace only (existing policy).

alter table public.memberships add column email text;

create or replace function private.fill_member_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.email := (select u.email from auth.users u where u.id = new.user_id);
  return new;
end;
$$;

create trigger memberships_fill_email
before insert or update on public.memberships
for each row execute function private.fill_member_email();

update public.memberships m set email = u.email from auth.users u where u.id = m.user_id;
