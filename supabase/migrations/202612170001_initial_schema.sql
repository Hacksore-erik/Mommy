-- Mommy initial schema. Apply to a fresh Supabase project.
create extension if not exists pgcrypto;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.families (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Моя семья',
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);
create table public.family_members (
  family_id uuid not null references public.families(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'parent' check (role in ('parent','caregiver','viewer')),
  joined_at timestamptz not null default now(),
  primary key (family_id,user_id)
);
create table public.children (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  name text not null,
  birth_date date not null,
  sex text check (sex in ('female','male','not_specified')),
  avatar_path text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.care_logs (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children(id) on delete cascade,
  family_id uuid not null references public.families(id) on delete cascade,
  created_by uuid not null references auth.users(id),
  kind text not null check (kind in ('feeding','sleep','diaper','bath','temperature','medicine','other')),
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  amount numeric,
  unit text,
  details jsonb not null default '{}'::jsonb,
  note text,
  created_at timestamptz not null default now()
);
create table public.growth_records (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children(id) on delete cascade,
  family_id uuid not null references public.families(id) on delete cascade,
  measured_at date not null default current_date,
  height_cm numeric check (height_cm is null or height_cm > 0),
  weight_kg numeric check (weight_kg is null or weight_kg > 0),
  head_circumference_cm numeric check (head_circumference_cm is null or head_circumference_cm > 0),
  note text,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);
create table public.milestones (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children(id) on delete cascade,
  family_id uuid not null references public.families(id) on delete cascade,
  title text not null,
  category text not null default 'other',
  achieved_at date,
  expected boolean not null default false,
  note text,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);
create table public.memories (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children(id) on delete cascade,
  family_id uuid not null references public.families(id) on delete cascade,
  title text,
  description text,
  media_path text,
  captured_at timestamptz not null default now(),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);

create index children_family_id_idx on public.children(family_id);
create index care_logs_child_started_idx on public.care_logs(child_id,started_at desc);
create index growth_records_child_date_idx on public.growth_records(child_id,measured_at desc);
create index milestones_child_date_idx on public.milestones(child_id,achieved_at);
create index memories_child_date_idx on public.memories(child_id,captured_at desc);

alter table public.profiles enable row level security;
alter table public.families enable row level security;
alter table public.family_members enable row level security;
alter table public.children enable row level security;
alter table public.care_logs enable row level security;
alter table public.growth_records enable row level security;
alter table public.milestones enable row level security;
alter table public.memories enable row level security;

create policy profiles_select_self on public.profiles for select to authenticated using (id=(select auth.uid()));
create policy profiles_insert_self on public.profiles for insert to authenticated with check (id=(select auth.uid()));
create policy profiles_update_self on public.profiles for update to authenticated using (id=(select auth.uid())) with check (id=(select auth.uid()));

create policy families_select_member on public.families for select to authenticated
using (exists(select 1 from public.family_members fm where fm.family_id=id and fm.user_id=(select auth.uid())));
create policy families_insert_creator on public.families for insert to authenticated with check (created_by=(select auth.uid()));
create policy families_update_parent on public.families for update to authenticated
using (exists(select 1 from public.family_members fm where fm.family_id=id and fm.user_id=(select auth.uid()) and fm.role='parent'))
with check (exists(select 1 from public.family_members fm where fm.family_id=id and fm.user_id=(select auth.uid()) and fm.role='parent'));

-- Membership policies intentionally avoid self-referential reads of family_members.
create policy family_members_select_self on public.family_members for select to authenticated using (user_id=(select auth.uid()));
create policy family_members_insert_creator_self on public.family_members for insert to authenticated
with check (user_id=(select auth.uid()) and exists(select 1 from public.families f where f.id=family_id and f.created_by=(select auth.uid())));
create policy family_members_delete_self on public.family_members for delete to authenticated using (user_id=(select auth.uid()));

create policy children_family_access on public.children for all to authenticated
using (exists(select 1 from public.family_members fm where fm.family_id=family_id and fm.user_id=(select auth.uid())))
with check (exists(select 1 from public.family_members fm where fm.family_id=family_id and fm.user_id=(select auth.uid())));
create policy care_logs_family_access on public.care_logs for all to authenticated
using (exists(select 1 from public.family_members fm where fm.family_id=family_id and fm.user_id=(select auth.uid())))
with check (exists(select 1 from public.family_members fm where fm.family_id=family_id and fm.user_id=(select auth.uid())) and created_by=(select auth.uid()));
create policy growth_records_family_access on public.growth_records for all to authenticated
using (exists(select 1 from public.family_members fm where fm.family_id=family_id and fm.user_id=(select auth.uid())))
with check (exists(select 1 from public.family_members fm where fm.family_id=family_id and fm.user_id=(select auth.uid())) and created_by=(select auth.uid()));
create policy milestones_family_access on public.milestones for all to authenticated
using (exists(select 1 from public.family_members fm where fm.family_id=family_id and fm.user_id=(select auth.uid())))
with check (exists(select 1 from public.family_members fm where fm.family_id=family_id and fm.user_id=(select auth.uid())) and created_by=(select auth.uid()));
create policy memories_family_access on public.memories for all to authenticated
using (exists(select 1 from public.family_members fm where fm.family_id=family_id and fm.user_id=(select auth.uid())))
with check (exists(select 1 from public.family_members fm where fm.family_id=family_id and fm.user_id=(select auth.uid())) and created_by=(select auth.uid()));

grant select,insert,update on public.profiles to authenticated;
grant select,insert,update on public.families to authenticated;
grant select,insert,update,delete on public.family_members to authenticated;
grant select,insert,update,delete on public.children to authenticated;
grant select,insert,update,delete on public.care_logs to authenticated;
grant select,insert,update,delete on public.growth_records to authenticated;
grant select,insert,update,delete on public.milestones to authenticated;
grant select,insert,update,delete on public.memories to authenticated;
