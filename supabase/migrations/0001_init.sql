-- BriefReady — initial schema (Supabase Postgres)
--
-- Design: aggregate document pattern. Each project row mirrors the scalar
-- fields needed for RLS, indexes and sharing queries, while `data` (JSONB)
-- holds the complete SavedAnalysis payload (requirements, questions, brief,
-- versions, change requests, deployments, activity log). This avoids
-- duplicating every nested entity into its own table while keeping
-- server-enforced authorization on the relational columns.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- profiles: one row per auth user, carrying the app role.
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text not null unique,
  display_name text,
  role        text not null check (role in ('workspace-owner', 'client')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists profiles_email_idx on public.profiles (email);

-- ---------------------------------------------------------------------------
-- projects: owner-managed aggregate + mirror columns for access control.
-- ---------------------------------------------------------------------------
create table if not exists public.projects (
  id                text primary key,               -- SavedAnalysis.id (app-generated)
  owner_id          uuid not null references public.profiles (id) on delete cascade,
  name              text not null,
  category          text not null default '',
  status            text not null default 'Draft',
  client_email      text,                            -- set when shared with a client
  shared_with_client boolean not null default false,
  shared_at         timestamptz,
  data              jsonb not null,                  -- full SavedAnalysis payload
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index if not exists projects_owner_idx   on public.projects (owner_id);
create index if not exists projects_client_idx  on public.projects (client_email)
  where shared_with_client = true;
create index if not exists projects_data_gin    on public.projects using gin (data);

-- Keep updated_at fresh on every write.
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists projects_touch on public.projects;
create trigger projects_touch
  before update on public.projects
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.projects enable row level security;

-- Profiles: a user may read their own profile; owners may read client profiles
-- they share projects with (needed to resolve the client picker).
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);

create policy "profiles_select_shared_clients" on public.profiles
  for select using (
    exists (
      select 1 from public.projects p
      where p.client_email = profiles.email
        and p.shared_with_client = true
        and p.owner_id = auth.uid()
    )
  );

create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);

create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- Projects: owners have full access to their own rows. Clients may READ rows
-- shared with their account email. Clients never write directly — all client
-- mutations go through the FastAPI backend (service role) after JWT + sharing
-- verification, so no client INSERT/UPDATE/DELETE policy exists here.
create policy "projects_owner_all" on public.projects
  for all using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

create policy "projects_client_read" on public.projects
  for select using (
    shared_with_client = true
    and client_email is not null
    and lower(client_email) = lower(
      coalesce(auth.jwt() ->> 'email', '')
    )
  );

-- ---------------------------------------------------------------------------
-- Helper: resolve the caller's profile role server-side (used by backend
-- permission checks and available to future RPCs).
-- ---------------------------------------------------------------------------
create or replace function public.current_profile_role()
returns text language sql stable security definer
set search_path = public as $$
  select role from public.profiles where id = auth.uid() limit 1;
$$;
