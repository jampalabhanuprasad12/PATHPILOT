-- PathPilot production schema (optional cloud path)
-- Local-first client ships without this. Enable when you need authenticated,
-- multi-device persistence. Every table is protected by row-level security.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  stage text not null default '' check (stage in ('', 'class10', 'intermediate', 'college')),
  current_class text not null default '',
  stream text not null default '',
  interests text[] not null default '{}',
  activities text[] not null default '{}',
  skills text[] not null default '{}',
  career_interests text[] not null default '{}',
  learning_style text not null default '' check (learning_style in ('', 'visual', 'reading', 'practice', 'discussion')),
  study_hours numeric(4, 2) not null default 2 check (study_hours > 0 and study_hours <= 24),
  goals text not null default '',
  language text not null default '',
  target_career_id text,
  onboarded boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- roadmaps
-- ---------------------------------------------------------------------------
create table if not exists public.roadmaps (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  career_id text not null,
  stages jsonb not null default '[]'::jsonb check (jsonb_typeof(stages) = 'array'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists roadmaps_user_created_idx on public.roadmaps (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- roadmap progress (one row per user)
-- ---------------------------------------------------------------------------
create table if not exists public.roadmap_progress (
  user_id uuid primary key references auth.users (id) on delete cascade,
  completed_stage_ids text[] not null default '{}',
  completed_checklist_ids text[] not null default '{}',
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- portfolio projects
-- ---------------------------------------------------------------------------
create table if not exists public.user_projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  project_id text not null,
  status text not null default 'planned' check (status in ('planned', 'in-progress', 'completed')),
  repo_url text not null default '' check (repo_url = '' or repo_url ~* '^https?://'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, project_id)
);

create index if not exists user_projects_user_created_idx on public.user_projects (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- opportunity applications
-- ---------------------------------------------------------------------------
create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  opportunity_id text not null,
  status text not null default 'saved' check (status in ('saved', 'applied', 'interview', 'offer', 'closed')),
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, opportunity_id)
);

create index if not exists applications_user_updated_idx on public.applications (user_id, updated_at desc);

-- ---------------------------------------------------------------------------
-- journey timeline
-- ---------------------------------------------------------------------------
create table if not exists public.timeline_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 3 and 120),
  detail text not null default '' check (char_length(detail) <= 300),
  kind text not null check (kind in ('milestone', 'project', 'skill', 'application', 'plan', 'profile')),
  created_at timestamptz not null default now()
);

create index if not exists timeline_events_user_created_idx on public.timeline_events (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- weekly learning plans
-- ---------------------------------------------------------------------------
create table if not exists public.weekly_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  week_of date not null default current_date,
  hours_available numeric(4, 2) not null check (hours_available > 0 and hours_available <= 24),
  days jsonb not null default '[]'::jsonb check (jsonb_typeof(days) = 'array'),
  created_at timestamptz not null default now()
);

create index if not exists weekly_plans_user_created_idx on public.weekly_plans (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- agent messages (optional; apply a retention policy in production)
-- ---------------------------------------------------------------------------
create table if not exists public.agent_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('user', 'pilot')),
  text text not null check (char_length(text) between 1 and 4000),
  source text not null check (source in ('engine', 'gemini', 'demo')),
  suggestions jsonb not null default '[]'::jsonb check (jsonb_typeof(suggestions) = 'array'),
  created_at timestamptz not null default now()
);

create index if not exists agent_messages_user_created_idx on public.agent_messages (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- updated_at maintenance
-- ---------------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_touch_updated_at on public.profiles;
create trigger profiles_touch_updated_at before update on public.profiles
  for each row execute function public.touch_updated_at();

drop trigger if exists roadmaps_touch_updated_at on public.roadmaps;
create trigger roadmaps_touch_updated_at before update on public.roadmaps
  for each row execute function public.touch_updated_at();

drop trigger if exists roadmap_progress_touch_updated_at on public.roadmap_progress;
create trigger roadmap_progress_touch_updated_at before update on public.roadmap_progress
  for each row execute function public.touch_updated_at();

drop trigger if exists user_projects_touch_updated_at on public.user_projects;
create trigger user_projects_touch_updated_at before update on public.user_projects
  for each row execute function public.touch_updated_at();

drop trigger if exists applications_touch_updated_at on public.applications;
create trigger applications_touch_updated_at before update on public.applications
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- create a profile row for every new auth user
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- row-level security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.roadmaps enable row level security;
alter table public.roadmap_progress enable row level security;
alter table public.user_projects enable row level security;
alter table public.applications enable row level security;
alter table public.timeline_events enable row level security;
alter table public.weekly_plans enable row level security;
alter table public.agent_messages enable row level security;

-- profiles: owner only
create policy "profiles_select_own" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated with check ((select auth.uid()) = id);
create policy "profiles_update_own" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy "profiles_delete_own" on public.profiles
  for delete to authenticated using ((select auth.uid()) = id);

-- roadmaps
create policy "roadmaps_select_own" on public.roadmaps
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "roadmaps_insert_own" on public.roadmaps
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "roadmaps_update_own" on public.roadmaps
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "roadmaps_delete_own" on public.roadmaps
  for delete to authenticated using ((select auth.uid()) = user_id);

-- roadmap progress
create policy "progress_select_own" on public.roadmap_progress
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "progress_insert_own" on public.roadmap_progress
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "progress_update_own" on public.roadmap_progress
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "progress_delete_own" on public.roadmap_progress
  for delete to authenticated using ((select auth.uid()) = user_id);

-- portfolio projects
create policy "projects_select_own" on public.user_projects
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "projects_insert_own" on public.user_projects
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "projects_update_own" on public.user_projects
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "projects_delete_own" on public.user_projects
  for delete to authenticated using ((select auth.uid()) = user_id);

-- applications
create policy "applications_select_own" on public.applications
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "applications_insert_own" on public.applications
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "applications_update_own" on public.applications
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "applications_delete_own" on public.applications
  for delete to authenticated using ((select auth.uid()) = user_id);

-- timeline
create policy "timeline_select_own" on public.timeline_events
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "timeline_insert_own" on public.timeline_events
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "timeline_update_own" on public.timeline_events
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "timeline_delete_own" on public.timeline_events
  for delete to authenticated using ((select auth.uid()) = user_id);

-- weekly plans
create policy "plans_select_own" on public.weekly_plans
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "plans_insert_own" on public.weekly_plans
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "plans_update_own" on public.weekly_plans
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "plans_delete_own" on public.weekly_plans
  for delete to authenticated using ((select auth.uid()) = user_id);

-- agent messages
create policy "messages_select_own" on public.agent_messages
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "messages_insert_own" on public.agent_messages
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "messages_update_own" on public.agent_messages
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "messages_delete_own" on public.agent_messages
  for delete to authenticated using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- grants: authenticated only; anonymous clients get nothing
-- ---------------------------------------------------------------------------
revoke all on public.profiles, public.roadmaps, public.roadmap_progress,
  public.user_projects, public.applications, public.timeline_events,
  public.weekly_plans, public.agent_messages from anon;

grant select, insert, update, delete on public.profiles, public.roadmaps,
  public.roadmap_progress, public.user_projects, public.applications,
  public.timeline_events, public.weekly_plans, public.agent_messages
  to authenticated;
