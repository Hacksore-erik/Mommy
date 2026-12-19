-- Scope every child-related row to the signed-in user's family.
-- Use the SECURITY DEFINER membership helper to avoid recursive RLS evaluation.
drop policy if exists children_family_access on public.children;
create policy children_family_access on public.children
for all to authenticated
using (public.is_family_member(family_id))
with check (public.is_family_member(family_id));

drop policy if exists care_logs_family_access on public.care_logs;
create policy care_logs_family_access on public.care_logs
for all to authenticated
using (public.is_family_member(family_id))
with check (public.is_family_member(family_id) and created_by=(select auth.uid()));

drop policy if exists growth_records_family_access on public.growth_records;
create policy growth_records_family_access on public.growth_records
for all to authenticated
using (public.is_family_member(family_id))
with check (public.is_family_member(family_id) and created_by=(select auth.uid()));

drop policy if exists milestones_family_access on public.milestones;
create policy milestones_family_access on public.milestones
for all to authenticated
using (public.is_family_member(family_id))
with check (public.is_family_member(family_id) and created_by=(select auth.uid()));

drop policy if exists memories_family_access on public.memories;
create policy memories_family_access on public.memories
for all to authenticated
using (public.is_family_member(family_id))
with check (public.is_family_member(family_id) and created_by=(select auth.uid()));
