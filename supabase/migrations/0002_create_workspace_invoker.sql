-- create_workspace runs as the signed-in user instead of with elevated rights
-- (Supabase security advisor 0029). The insert policy already allows it, and
-- the owner trigger adds the membership. The ID is made first so the insert
-- needs no RETURNING, which would run before the owner membership exists.

create or replace function public.create_workspace(workspace_name text)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  new_id uuid := gen_random_uuid();
begin
  if (select auth.uid()) is null then
    raise exception 'Sign in to create a workspace.';
  end if;
  insert into public.workspaces (id, name, created_by) values (new_id, btrim(workspace_name), (select auth.uid()));
  return new_id;
end;
$$;

revoke all on function public.create_workspace(text) from public, anon;
grant execute on function public.create_workspace(text) to authenticated;
