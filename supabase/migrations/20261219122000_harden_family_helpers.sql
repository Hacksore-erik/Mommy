-- Keep membership helpers outside the exposed Data API schema.
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create or replace function private.is_family_member(p_family_id uuid)
returns boolean
language sql stable security definer
set search_path=public,pg_temp
as $$
  select exists(select 1 from public.family_members where family_id=p_family_id and user_id=(select auth.uid()));
$$;

create or replace function private.is_family_parent(p_family_id uuid)
returns boolean
language sql stable security definer
set search_path=public,pg_temp
as $$
  select exists(select 1 from public.family_members where family_id=p_family_id and user_id=(select auth.uid()) and role='parent');
$$;

revoke all on function private.is_family_member(uuid) from public, anon;
revoke all on function private.is_family_parent(uuid) from public, anon;
grant execute on function private.is_family_member(uuid) to authenticated;
grant execute on function private.is_family_parent(uuid) to authenticated;

-- The creator must be able to read their just-created family to add themselves as its first member.
drop policy if exists families_select_creator on public.families;
create policy families_select_creator on public.families
for select to authenticated using (created_by=(select auth.uid()));

drop policy if exists family_members_select_family on public.family_members;
create policy family_members_select_family on public.family_members
for select to authenticated using (private.is_family_member(family_id));

drop policy if exists family_members_insert_authorized on public.family_members;
create policy family_members_insert_authorized on public.family_members
for insert to authenticated with check (
  (user_id=(select auth.uid()) and exists(select 1 from public.families f where f.id=family_id and f.created_by=(select auth.uid())))
  or private.is_family_parent(family_id)
);

drop policy if exists family_members_update_parent on public.family_members;
create policy family_members_update_parent on public.family_members
for update to authenticated using (private.is_family_parent(family_id))
with check (private.is_family_parent(family_id));

drop policy if exists family_members_delete_authorized on public.family_members;
create policy family_members_delete_authorized on public.family_members
for delete to authenticated using (user_id=(select auth.uid()) or private.is_family_parent(family_id));

drop policy if exists children_family_access on public.children;
create policy children_family_access on public.children
for all to authenticated using (private.is_family_member(family_id))
with check (private.is_family_member(family_id));

drop policy if exists care_logs_family_access on public.care_logs;
create policy care_logs_family_access on public.care_logs
for all to authenticated using (private.is_family_member(family_id))
with check (private.is_family_member(family_id) and created_by=(select auth.uid()));

drop policy if exists growth_records_family_access on public.growth_records;
create policy growth_records_family_access on public.growth_records
for all to authenticated using (private.is_family_member(family_id))
with check (private.is_family_member(family_id) and created_by=(select auth.uid()));

drop policy if exists milestones_family_access on public.milestones;
create policy milestones_family_access on public.milestones
for all to authenticated using (private.is_family_member(family_id))
with check (private.is_family_member(family_id) and created_by=(select auth.uid()));

drop policy if exists memories_family_access on public.memories;
create policy memories_family_access on public.memories
for all to authenticated using (private.is_family_member(family_id))
with check (private.is_family_member(family_id) and created_by=(select auth.uid()));

-- Remove the earlier helpers from the exposed public schema.
revoke all on function public.is_family_member(uuid) from public, anon, authenticated;
revoke all on function public.is_family_parent(uuid) from public, anon, authenticated;
drop function public.is_family_member(uuid);
drop function public.is_family_parent(uuid);
