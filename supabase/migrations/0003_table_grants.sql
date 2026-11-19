-- New Supabase projects no longer grant table access to API roles by
-- default. Signed-in users get exactly what the policies need; row-level
-- security still decides which rows. No TRUNCATE (it bypasses row-level
-- security) and nothing for signed-out visitors. The service role is for
-- the invite route and local scripts only.

revoke all on public.workspaces, public.memberships, public.projects from anon, authenticated;
grant select, insert, update, delete on public.workspaces, public.memberships, public.projects to authenticated;
grant all on public.workspaces, public.memberships, public.projects to service_role;
