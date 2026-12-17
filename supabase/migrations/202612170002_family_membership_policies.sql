-- Helper functions prevent recursive RLS checks while allowing family members
-- to see and manage the shared membership list according to their role.
create or replace function public.is_family_member(p_family_id uuid)
returns boolean language sql stable security definer set search_path=public
as $$
  select exists(select 1 from public.family_members where family_id=p_family_id and user_id=auth.uid());
$$;

create or replace function public.is_family_parent(p_family_id uuid)
returns boolean language sql stable security definer set search_path=public
as $$
  select exists(select 1 from public.family_members where family_id=p_family_id and user_id=auth.uid() and role='parent');
$$;

drop policy if exists family_members_select_self on public.family_members;
drop policy if exists family_members_insert_creator_self on public.family_members;
drop policy if exists family_members_delete_self on public.family_members;

create policy family_members_select_family on public.family_members
for select to authenticated using (public.is_family_member(family_id));

create policy family_members_insert_authorized on public.family_members
for insert to authenticated with check (
  (user_id=auth.uid() and exists(select 1 from public.families f where f.id=family_id and f.created_by=auth.uid()))
  or public.is_family_parent(family_id)
);

create policy family_members_update_parent on public.family_members
for update to authenticated using (public.is_family_parent(family_id))
with check (public.is_family_parent(family_id));

create policy family_members_delete_authorized on public.family_members
for delete to authenticated using (user_id=auth.uid() or public.is_family_parent(family_id));
