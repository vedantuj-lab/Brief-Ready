-- BriefReady — normalized relational tables (0002)
--
-- The application keeps a single authoritative aggregate per project in
-- public.projects.data (JSONB). This migration adds the normalized relational
-- tables required by the data model and keeps them synchronised automatically
-- via triggers — every INSERT/UPDATE on projects rebuilds the child rows from
-- the JSONB payload, so there is exactly one write path and no drift.
--
-- Child tables carry the scalar columns needed for indexing/filtering plus a
-- `payload` JSONB column preserving the full entity record.

-- ---------------------------------------------------------------------------
-- project_memberships: explicit client↔project sharing records.
-- Derived from projects.shared_with_client / client_email.
-- ---------------------------------------------------------------------------
create table if not exists public.project_memberships (
  project_id  text not null references public.projects (id) on delete cascade,
  client_email text not null,
  shared_at   timestamptz,
  created_at  timestamptz not null default now(),
  primary key (project_id, client_email)
);
create index if not exists project_memberships_client_idx
  on public.project_memberships (lower(client_email));

-- ---------------------------------------------------------------------------
-- requirement_items: extracted requirements per project.
-- ---------------------------------------------------------------------------
create table if not exists public.requirement_items (
  id          text not null,
  project_id  text not null references public.projects (id) on delete cascade,
  category    text,
  title       text,
  seq         int not null default 0,
  payload     jsonb not null,
  primary key (project_id, id)
);
create index if not exists requirement_items_project_idx
  on public.requirement_items (project_id);

-- ---------------------------------------------------------------------------
-- clarification_questions + client_responses
-- ---------------------------------------------------------------------------
create table if not exists public.clarification_questions (
  id          text not null,
  project_id  text not null references public.projects (id) on delete cascade,
  question    text,
  priority    text,
  answered    boolean not null default false,
  seq         int not null default 0,
  payload     jsonb not null,
  primary key (project_id, id)
);
create index if not exists clarification_questions_project_idx
  on public.clarification_questions (project_id);

create table if not exists public.client_responses (
  id           text not null,
  project_id   text not null references public.projects (id) on delete cascade,
  question_id  text,
  kind         text not null default 'answer', -- 'answer' | 'requirement-review' | 'change-request' | 'brief-decision' | 'link-issue'
  actor_email  text,
  submitted_at timestamptz,
  payload      jsonb not null,
  primary key (project_id, id)
);
create index if not exists client_responses_project_idx
  on public.client_responses (project_id);

-- ---------------------------------------------------------------------------
-- project_briefs + brief_versions
-- ---------------------------------------------------------------------------
create table if not exists public.project_briefs (
  project_id   text primary key references public.projects (id) on delete cascade,
  approval_status text,
  payload      jsonb not null,
  updated_at   timestamptz not null default now()
);

create table if not exists public.brief_versions (
  project_id  text not null references public.projects (id) on delete cascade,
  version     int not null,
  summary     text,
  approval_status text,
  at          timestamptz,
  payload     jsonb not null,
  primary key (project_id, version)
);
create index if not exists brief_versions_project_idx
  on public.brief_versions (project_id);

-- ---------------------------------------------------------------------------
-- change_requests + deployment_links + activity_events + requirement_history
-- ---------------------------------------------------------------------------
create table if not exists public.change_requests (
  id           text not null,
  project_id   text not null references public.projects (id) on delete cascade,
  requirement_id text,
  status       text,
  submitted_at timestamptz,
  updated_at   timestamptz,
  payload      jsonb not null,
  primary key (project_id, id)
);
create index if not exists change_requests_project_idx
  on public.change_requests (project_id);

create table if not exists public.deployment_links (
  id           text not null,
  project_id   text not null references public.projects (id) on delete cascade,
  name         text,
  url          text,
  environment  text,
  platform     text,
  is_primary   boolean not null default false,
  shared_with_client boolean not null default false,
  updated_at   timestamptz,
  payload      jsonb not null,
  primary key (project_id, id)
);
create index if not exists deployment_links_project_idx
  on public.deployment_links (project_id);

create table if not exists public.activity_events (
  id         text not null,
  project_id text not null references public.projects (id) on delete cascade,
  type       text,
  actor      text,
  at         timestamptz,
  message    text,
  payload    jsonb not null,
  primary key (project_id, id)
);
create index if not exists activity_events_project_idx
  on public.activity_events (project_id, at desc);

create table if not exists public.requirement_history (
  id           text not null,
  project_id   text not null references public.projects (id) on delete cascade,
  requirement_id text,
  updated_at   timestamptz,
  payload      jsonb not null,
  primary key (project_id, id)
);
create index if not exists requirement_history_project_idx
  on public.requirement_history (project_id);

-- ---------------------------------------------------------------------------
-- Sync function: rebuild all child rows for a project from projects.data.
-- ---------------------------------------------------------------------------
create or replace function public.sync_project_children(p_project_id text)
returns void language plpgsql security definer
set search_path = public as $$
declare
  v_data jsonb;
begin
  select data into v_data from public.projects where id = p_project_id;
  if v_data is null then
    return;
  end if;

  -- membership
  delete from public.project_memberships where project_id = p_project_id;
  if coalesce((v_data->>'sharedWithClient')::boolean, false)
     and nullif(v_data->>'sharedClientEmail','') is not null then
    insert into public.project_memberships (project_id, client_email, shared_at)
    values (
      p_project_id,
      lower(v_data->>'sharedClientEmail'),
      nullif(v_data->>'sharedAt','')::timestamptz
    )
    on conflict do nothing;
  end if;

  -- requirements
  delete from public.requirement_items where project_id = p_project_id;
  insert into public.requirement_items (id, project_id, category, title, seq, payload)
  select
    coalesce(elem->>'id', 'req-' || ord),
    p_project_id,
    elem->>'category',
    elem->>'title',
    ord::int - 1,
    elem
  from jsonb_array_elements(coalesce(v_data->'requirements','[]'::jsonb))
    with ordinality as t(elem, ord);

  -- clarification questions
  delete from public.clarification_questions where project_id = p_project_id;
  insert into public.clarification_questions
    (id, project_id, question, priority, answered, seq, payload)
  select
    coalesce(elem->>'id', 'q-' || ord),
    p_project_id,
    elem->>'question',
    elem->>'priority',
    coalesce((elem->>'answered')::boolean, false)
      or (elem->'clientResponse') is not null,
    ord::int - 1,
    elem
  from jsonb_array_elements(coalesce(v_data->'questions','[]'::jsonb))
    with ordinality as t(elem, ord);

  -- client responses: question answers + requirement reviews + change-request
  -- submissions + brief decisions + link-issue reports, all derived from the
  -- aggregate so history is preserved.
  delete from public.client_responses where project_id = p_project_id;
  insert into public.client_responses (id, project_id, question_id, kind, actor_email, submitted_at, payload)
  select
    'resp-q-' || coalesce(elem->>'id', ord::text),
    p_project_id,
    elem->>'id',
    'answer',
    lower(coalesce(v_data->>'sharedClientEmail','')),
    nullif(elem->'clientResponse'->>'submittedAt','')::timestamptz,
    elem->'clientResponse'
  from jsonb_array_elements(coalesce(v_data->'questions','[]'::jsonb))
    with ordinality as t(elem, ord)
  where elem->'clientResponse' is not null;

  insert into public.client_responses (id, project_id, kind, actor_email, submitted_at, payload)
  select
    'resp-rr-' || coalesce(elem->>'id', ord::text),
    p_project_id,
    'requirement-review',
    lower(coalesce(v_data->>'sharedClientEmail','')),
    nullif(elem->'clientReview'->>'at','')::timestamptz,
    elem->'clientReview'
  from jsonb_array_elements(coalesce(v_data->'requirements','[]'::jsonb))
    with ordinality as t(elem, ord)
  where elem->'clientReview' is not null;

  insert into public.client_responses (id, project_id, kind, actor_email, submitted_at, payload)
  select
    'resp-cr-' || coalesce(elem->>'id', ord::text),
    p_project_id,
    'change-request',
    lower(coalesce(v_data->>'sharedClientEmail','')),
    nullif(elem->>'submittedAt','')::timestamptz,
    elem
  from jsonb_array_elements(coalesce(v_data->'changeRequests','[]'::jsonb))
    with ordinality as t(elem, ord);

  -- brief approval decision
  if v_data->'briefApproval' is not null then
    insert into public.client_responses (id, project_id, kind, actor_email, submitted_at, payload)
    values (
      'resp-ba-' || p_project_id,
      p_project_id,
      'brief-decision',
      lower(coalesce(v_data->>'sharedClientEmail','')),
      nullif(v_data->'briefApproval'->>'at','')::timestamptz,
      v_data->'briefApproval'
    )
    on conflict (project_id, id) do update set payload = excluded.payload;
  end if;

  -- link issue reports from client activity events
  insert into public.client_responses (id, project_id, kind, actor_email, submitted_at, payload)
  select
    'resp-li-' || coalesce(elem->>'id', ord::text),
    p_project_id,
    'link-issue',
    lower(coalesce(v_data->>'sharedClientEmail','')),
    nullif(elem->>'at','')::timestamptz,
    elem
  from jsonb_array_elements(coalesce(v_data->'activityLog','[]'::jsonb))
    with ordinality as t(elem, ord)
  where elem->>'type' = 'link-issue-reported'
    and elem->>'actor' = 'client'
  on conflict (project_id, id) do nothing;

  -- project brief (latest structured brief)
  delete from public.project_briefs where project_id = p_project_id;
  if v_data->'structuredBrief' is not null or v_data->'brief' is not null then
    insert into public.project_briefs (project_id, approval_status, payload, updated_at)
    values (
      p_project_id,
      v_data->'briefApproval'->>'status',
      jsonb_build_object(
        'brief', v_data->'brief',
        'structuredBrief', v_data->'structuredBrief',
        'briefApproval', v_data->'briefApproval'
      ),
      coalesce(nullif(v_data->>'updatedAt','')::timestamptz, now())
    );
  end if;

  -- brief versions
  delete from public.brief_versions where project_id = p_project_id;
  insert into public.brief_versions (project_id, version, summary, approval_status, at, payload)
  select
    p_project_id,
    coalesce((elem->>'version')::int, ord::int),
    elem->>'summary',
    elem->>'approvalStatus',
    nullif(elem->>'at','')::timestamptz,
    elem
  from jsonb_array_elements(coalesce(v_data->'briefVersions','[]'::jsonb))
    with ordinality as t(elem, ord);

  -- change requests
  delete from public.change_requests where project_id = p_project_id;
  insert into public.change_requests
    (id, project_id, requirement_id, status, submitted_at, updated_at, payload)
  select
    coalesce(elem->>'id', 'cr-' || ord),
    p_project_id,
    elem->>'requirementId',
    elem->>'status',
    nullif(elem->>'submittedAt','')::timestamptz,
    nullif(elem->>'updatedAt','')::timestamptz,
    elem
  from jsonb_array_elements(coalesce(v_data->'changeRequests','[]'::jsonb))
    with ordinality as t(elem, ord);

  -- deployment links
  delete from public.deployment_links where project_id = p_project_id;
  insert into public.deployment_links
    (id, project_id, name, url, environment, platform, is_primary,
     shared_with_client, updated_at, payload)
  select
    coalesce(elem->>'id', 'dep-' || ord),
    p_project_id,
    elem->>'name',
    elem->>'url',
    elem->>'environment',
    elem->>'platform',
    coalesce((elem->>'isPrimary')::boolean, false),
    coalesce((elem->>'sharedWithClient')::boolean, true),
    nullif(elem->>'updatedAt','')::timestamptz,
    elem
  from jsonb_array_elements(coalesce(v_data->'deployments','[]'::jsonb))
    with ordinality as t(elem, ord);

  -- activity events
  delete from public.activity_events where project_id = p_project_id;
  insert into public.activity_events (id, project_id, type, actor, at, message, payload)
  select
    coalesce(elem->>'id', 'act-' || ord),
    p_project_id,
    elem->>'type',
    elem->>'actor',
    nullif(elem->>'at','')::timestamptz,
    elem->>'message',
    elem
  from jsonb_array_elements(coalesce(v_data->'activityLog','[]'::jsonb))
    with ordinality as t(elem, ord);

  -- requirement history
  delete from public.requirement_history where project_id = p_project_id;
  insert into public.requirement_history (id, project_id, requirement_id, updated_at, payload)
  select
    coalesce(elem->>'id', 'hist-' || ord),
    p_project_id,
    elem->>'requirementId',
    nullif(elem->>'updatedAt','')::timestamptz,
    elem
  from jsonb_array_elements(coalesce(v_data->'requirementHistory','[]'::jsonb))
    with ordinality as t(elem, ord);
end $$;

-- Trigger wrapper: trigger functions take no arguments and read NEW/OLD.
-- Delegates to the helper above with the affected project's id.
create or replace function public.sync_project_children_trigger()
returns trigger language plpgsql security definer
set search_path = public as $$
begin
  perform public.sync_project_children(new.id);
  return new;
end $$;

-- Fire the sync after every project insert/update.
drop trigger if exists projects_sync_children on public.projects;
create trigger projects_sync_children
  after insert or update of data on public.projects
  for each row execute function public.sync_project_children_trigger();

-- Backfill existing rows.
do $$
declare r record;
begin
  for r in select id from public.projects loop
    perform public.sync_project_children(r.id);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- RLS for child tables: owners full access; clients read-only on projects
-- shared with their account email. No client writes — mutations flow through
-- the FastAPI backend which updates projects.data and the trigger mirrors.
-- ---------------------------------------------------------------------------
alter table public.project_memberships enable row level security;
alter table public.requirement_items enable row level security;
alter table public.clarification_questions enable row level security;
alter table public.client_responses enable row level security;
alter table public.project_briefs enable row level security;
alter table public.brief_versions enable row level security;
alter table public.change_requests enable row level security;
alter table public.deployment_links enable row level security;
alter table public.activity_events enable row level security;
alter table public.requirement_history enable row level security;

-- Reusable client-visibility predicate.
create or replace function public.client_can_read_project(p_project_id text)
returns boolean language sql stable security definer
set search_path = public as $$
  select exists (
    select 1 from public.projects p
    where p.id = p_project_id
      and p.shared_with_client = true
      and p.client_email is not null
      and lower(p.client_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

create or replace function public.is_project_owner(p_project_id text)
returns boolean language sql stable security definer
set search_path = public as $$
  select exists (
    select 1 from public.projects p
    where p.id = p_project_id and p.owner_id = auth.uid()
  );
$$;

-- project_memberships
drop policy if exists "pm_owner_all" on public.project_memberships;
drop policy if exists "pm_client_read" on public.project_memberships;
create policy "pm_owner_all" on public.project_memberships
  for all using (public.is_project_owner(project_id))
  with check (public.is_project_owner(project_id));
create policy "pm_client_read" on public.project_memberships
  for select using (public.client_can_read_project(project_id));

-- All remaining child tables share the same policy shape.
do $$
declare t text;
begin
  foreach t in array array[
    'requirement_items','clarification_questions','client_responses',
    'project_briefs','brief_versions','change_requests',
    'deployment_links','activity_events','requirement_history'
  ] loop
    execute format('drop policy if exists "%s_owner_all" on public.%I', t, t);
    execute format('drop policy if exists "%s_client_read" on public.%I', t, t);
    execute format(
      'create policy "%s_owner_all" on public.%I for all using (public.is_project_owner(project_id)) with check (public.is_project_owner(project_id))',
      t, t
    );
    execute format(
      'create policy "%s_client_read" on public.%I for select using (public.client_can_read_project(project_id))',
      t, t
    );
  end loop;
end $$;
