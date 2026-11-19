-- P0-1 step 1: shared workspaces for Normen AI.
--
-- One row per project, holding the whole Project object as JSON, with a
-- revision number so two people saving at once can never overwrite each
-- other silently. Row-level security on every table: members read their
-- workspace, owners and editors write, only owners delete or manage members.
--
-- Members are added by the invite route on the server (service role), so
-- there is no invites table. Public sign-ups are switched off in the
-- dashboard; people only get in through an owner's invite.

-- ---------- Tables ----------

create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 1 and 120),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.memberships (
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('owner', 'editor', 'viewer')),
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);
create index memberships_user_idx on public.memberships (user_id);

create table public.projects (
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  -- The app's own project ID, e.g. "p-m3k2-ab12cd34". Unique within a workspace.
  id text not null check (length(id) between 1 and 100),
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) < 2000000),
  rev integer not null default 1,
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid() references auth.users (id) on delete set null,
  primary key (workspace_id, id)
);

-- ---------- Membership lookup ----------
-- In a schema the API does not expose. Security definer so policies on
-- memberships can call it without recursing into their own policy.

create schema if not exists private;

create function private.role_in(ws uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select m.role from public.memberships m
  where m.workspace_id = ws and m.user_id = (select auth.uid())
$$;

revoke all on function private.role_in(uuid) from public;
grant usage on schema private to authenticated;
grant execute on function private.role_in(uuid) to authenticated;

-- ---------- Triggers ----------

-- Whoever creates a workspace becomes its owner.
create function private.add_creator_as_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.created_by is not null then
    insert into public.memberships (workspace_id, user_id, role) values (new.id, new.created_by, 'owner');
  end if;
  return new;
end;
$$;

create trigger workspaces_add_owner
after insert on public.workspaces
for each row execute function private.add_creator_as_owner();

-- A workspace always keeps at least one owner, unless the workspace itself is being deleted.
create function private.keep_an_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.role = 'owner'
     and (tg_op = 'DELETE' or new.role <> 'owner')
     and exists (select 1 from public.workspaces w where w.id = old.workspace_id)
     and not exists (
       select 1 from public.memberships m
       where m.workspace_id = old.workspace_id and m.role = 'owner' and m.user_id <> old.user_id
     ) then
    raise exception 'A workspace needs at least one owner.';
  end if;
  return coalesce(new, old);
end;
$$;

create trigger memberships_keep_owner
before update or delete on public.memberships
for each row execute function private.keep_an_owner();

-- Every project save bumps the revision and stamps who saved it.
-- A project cannot be moved to another workspace or given a new ID.
create function private.stamp_project()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.workspace_id <> old.workspace_id or new.id <> old.id then
    raise exception 'A project cannot change workspace or ID.';
  end if;
  new.rev := old.rev + 1;
  new.updated_at := now();
  new.updated_by := (select auth.uid());
  return new;
end;
$$;

create trigger projects_stamp
before update on public.projects
for each row execute function private.stamp_project();

-- New rows always start at revision 1, whatever the client sends.
create function private.start_project()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.rev := 1;
  new.updated_at := now();
  new.updated_by := (select auth.uid());
  return new;
end;
$$;

create trigger projects_start
before insert on public.projects
for each row execute function private.start_project();

-- ---------- Row-level security ----------

alter table public.workspaces enable row level security;
alter table public.memberships enable row level security;
alter table public.projects enable row level security;

-- Nothing is open to signed-out visitors.
revoke all on public.workspaces, public.memberships, public.projects from anon;

-- Workspaces
create policy "members read their workspaces" on public.workspaces
  for select to authenticated using (private.role_in(id) is not null);
create policy "signed-in users create workspaces they own" on public.workspaces
  for insert to authenticated with check (created_by = (select auth.uid()));
create policy "owners rename" on public.workspaces
  for update to authenticated using (private.role_in(id) = 'owner') with check (private.role_in(id) = 'owner');
create policy "owners delete" on public.workspaces
  for delete to authenticated using (private.role_in(id) = 'owner');

-- Memberships: members see who else is in the workspace; only owners change it.
create policy "members read members" on public.memberships
  for select to authenticated using (private.role_in(workspace_id) is not null);
create policy "owners add members" on public.memberships
  for insert to authenticated with check (private.role_in(workspace_id) = 'owner');
create policy "owners change roles" on public.memberships
  for update to authenticated using (private.role_in(workspace_id) = 'owner') with check (private.role_in(workspace_id) = 'owner');
create policy "owners remove members, anyone leaves" on public.memberships
  for delete to authenticated using (private.role_in(workspace_id) = 'owner' or user_id = (select auth.uid()));

-- Projects
create policy "members read projects" on public.projects
  for select to authenticated using (private.role_in(workspace_id) is not null);
create policy "owners and editors add projects" on public.projects
  for insert to authenticated with check (private.role_in(workspace_id) in ('owner', 'editor'));
create policy "owners and editors save projects" on public.projects
  for update to authenticated
  using (private.role_in(workspace_id) in ('owner', 'editor'))
  with check (private.role_in(workspace_id) in ('owner', 'editor'));
create policy "owners delete projects" on public.projects
  for delete to authenticated using (private.role_in(workspace_id) = 'owner');

-- ---------- Creating a workspace ----------
-- One call that creates the workspace and returns its ID. Inserting and
-- reading back in one request would run before the owner membership exists.

create function public.create_workspace(workspace_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_id uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'Sign in to create a workspace.';
  end if;
  insert into public.workspaces (name, created_by) values (btrim(workspace_name), (select auth.uid()))
  returning id into new_id;
  return new_id;
end;
$$;

revoke all on function public.create_workspace(text) from public, anon;
grant execute on function public.create_workspace(text) to authenticated;
