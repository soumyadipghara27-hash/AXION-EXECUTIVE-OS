-- ============================================================================
-- A3 — A Personal Staff for Everyone
-- Schema: 18 tables, per-user row-level security, indexes and timestamps.
--
-- This file is written for a dedicated `a3` schema so it can live inside an
-- existing Supabase project without touching the public schema.
-- Run it in the Supabase SQL editor, or with `supabase db push`.
-- Also add `a3` to Supabase Dashboard > API > Exposed schemas for PostgREST access.
-- ============================================================================

create schema if not exists a3;
create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- 1. Users & profiles
-- ---------------------------------------------------------------------------
create table if not exists a3.users (
  id          uuid primary key default gen_random_uuid(),
  auth_uid    uuid unique references auth.users (id) on delete cascade,
  email       text not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists a3.user_profiles (
  user_id            uuid primary key references a3.users (id) on delete cascade,
  full_name          text,
  timezone           text not null default 'Asia/Kolkata',
  work_start         time not null default '09:30',
  work_end           time not null default '18:30',
  memory_enabled     boolean not null default true,
  onboarded          boolean not null default false,
  notify_email       boolean not null default true,
  notify_in_app      boolean not null default true,
  notify_push        boolean not null default false,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 2. Conversations & messages
-- ---------------------------------------------------------------------------
create table if not exists a3.conversations (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references a3.users (id) on delete cascade,
  title       text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists a3.messages (
  id               uuid primary key default gen_random_uuid(),
  conversation_id  uuid not null references a3.conversations (id) on delete cascade,
  user_id          uuid not null references a3.users (id) on delete cascade,
  role             text not null check (role in ('user', 'assistant', 'system', 'tool')),
  content          text not null default '',
  tool_calls       jsonb,
  created_at       timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 3. Tasks & subtasks
-- ---------------------------------------------------------------------------
create table if not exists a3.tasks (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references a3.users (id) on delete cascade,
  title         text not null,
  description   text,
  status        text not null default 'todo' check (status in ('todo', 'in_progress', 'done')),
  priority      text not null default 'medium' check (priority in ('low', 'medium', 'high', 'urgent')),
  due_at        timestamptz,
  category      text not null default 'General',
  recurring     text not null default 'none' check (recurring in ('none', 'daily', 'weekly', 'monthly')),
  completed_at  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table if not exists a3.subtasks (
  id          uuid primary key default gen_random_uuid(),
  task_id     uuid not null references a3.tasks (id) on delete cascade,
  user_id     uuid not null references a3.users (id) on delete cascade,
  title       text not null,
  done        boolean not null default false,
  position    integer not null default 0,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 4. Calendar events & meetings
-- ---------------------------------------------------------------------------
create table if not exists a3.calendar_events (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references a3.users (id) on delete cascade,
  title       text not null,
  start_at    timestamptz not null,
  end_at      timestamptz not null,
  kind        text not null default 'meeting' check (kind in ('meeting', 'focus', 'personal', 'deadline')),
  meeting_id  uuid,
  created_at  timestamptz not null default now(),
  constraint calendar_events_time_order check (end_at > start_at)
);

create table if not exists a3.meetings (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references a3.users (id) on delete cascade,
  title             text not null,
  start_at          timestamptz not null,
  end_at            timestamptz not null,
  attendees         jsonb not null default '[]'::jsonb,
  location          text,
  video_link        text,
  agenda            text,
  notes             text,
  summary           text,
  reminder_minutes  integer not null default 15,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  constraint meetings_time_order check (end_at > start_at)
);

alter table a3.calendar_events
  drop constraint if exists calendar_events_meeting_fk;
alter table a3.calendar_events
  add constraint calendar_events_meeting_fk
  foreign key (meeting_id) references a3.meetings (id) on delete cascade;

-- ---------------------------------------------------------------------------
-- 5. Reminders
-- ---------------------------------------------------------------------------
create table if not exists a3.reminders (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references a3.users (id) on delete cascade,
  title           text not null,
  due_at          timestamptz not null,
  repeat_rule     text not null default 'none' check (repeat_rule in ('none', 'daily', 'weekly', 'monthly')),
  channel         text not null default 'in_app' check (channel in ('in_app', 'email', 'push')),
  dismissed       boolean not null default false,
  snoozed_until   timestamptz,
  linked_task_id  uuid references a3.tasks (id) on delete set null,
  created_at      timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 6. Emails
-- ---------------------------------------------------------------------------
create table if not exists a3.emails (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references a3.users (id) on delete cascade,
  external_id  text,
  from_email   text not null,
  from_name    text,
  subject      text not null default '',
  body         text not null default '',
  received_at  timestamptz not null default now(),
  read         boolean not null default false,
  important    boolean not null default false,
  category     text not null default 'other' check (category in ('work', 'hackathon', 'personal', 'finance', 'other')),
  is_draft     boolean not null default false,
  created_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 7. Notes & memories
-- ---------------------------------------------------------------------------
create table if not exists a3.notes (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references a3.users (id) on delete cascade,
  title       text not null,
  body        text not null default '',
  tags        jsonb not null default '[]'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists a3.user_memories (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references a3.users (id) on delete cascade,
  key         text not null,
  value       text not null,
  category    text not null default 'preference' check (category in ('preference', 'contact', 'project', 'routine')),
  approved    boolean not null default true,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 8. Automations
-- ---------------------------------------------------------------------------
create table if not exists a3.automations (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references a3.users (id) on delete cascade,
  name         text not null,
  description  text,
  enabled      boolean not null default true,
  runs         integer not null default 0,
  last_run_at  timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table if not exists a3.automation_steps (
  id             uuid primary key default gen_random_uuid(),
  automation_id  uuid not null references a3.automations (id) on delete cascade,
  user_id        uuid not null references a3.users (id) on delete cascade,
  type           text not null check (type in ('trigger', 'condition', 'action')),
  label          text not null,
  config         jsonb not null default '{}'::jsonb,
  position       integer not null default 0,
  created_at     timestamptz not null default now()
);

create table if not exists a3.automation_executions (
  id             uuid primary key default gen_random_uuid(),
  automation_id  uuid not null references a3.automations (id) on delete cascade,
  user_id        uuid not null references a3.users (id) on delete cascade,
  status         text not null check (status in ('success', 'failed')),
  message        text,
  duration_ms    integer,
  ran_at         timestamptz not null default now()
);

alter table a3.automation_executions
  add column if not exists duration_ms integer;

-- ---------------------------------------------------------------------------
-- 9. Notifications, activity & connected accounts
-- ---------------------------------------------------------------------------
create table if not exists a3.notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references a3.users (id) on delete cascade,
  title       text not null,
  body        text,
  kind        text not null default 'info' check (kind in ('info', 'reminder', 'automation', 'meeting', 'email')),
  read        boolean not null default false,
  created_at  timestamptz not null default now()
);

create table if not exists a3.activity_logs (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references a3.users (id) on delete cascade,
  actor       text not null default 'user' check (actor in ('user', 'ai', 'automation', 'system')),
  action      text not null,
  detail      text,
  created_at  timestamptz not null default now()
);

create table if not exists a3.connected_accounts (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references a3.users (id) on delete cascade,
  provider       text not null,
  status         text not null default 'disconnected' check (status in ('connected', 'disconnected', 'error')),
  access_token   text,
  refresh_token  text,
  expires_at     timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (user_id, provider)
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------
create index if not exists idx_tasks_user_status     on a3.tasks (user_id, status);
create index if not exists idx_tasks_user_due        on a3.tasks (user_id, due_at);
create index if not exists idx_subtasks_task         on a3.subtasks (task_id);
create index if not exists idx_events_user_start     on a3.calendar_events (user_id, start_at);
create index if not exists idx_meetings_user_start   on a3.meetings (user_id, start_at);
create index if not exists idx_reminders_user_due    on a3.reminders (user_id, due_at) where dismissed = false;
create index if not exists idx_emails_user_received  on a3.emails (user_id, received_at desc);
create index if not exists idx_notes_user_updated    on a3.notes (user_id, updated_at desc);
create index if not exists idx_memories_user         on a3.user_memories (user_id);
create index if not exists idx_messages_conversation on a3.messages (conversation_id, created_at);
create index if not exists idx_executions_automation on a3.automation_executions (automation_id, ran_at desc);
create index if not exists idx_activity_user_time    on a3.activity_logs (user_id, created_at desc);
create index if not exists idx_notifications_unread  on a3.notifications (user_id) where read = false;

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------
create or replace function a3.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array['users','user_profiles','tasks','meetings','notes','automations','connected_accounts','conversations']
  loop
    execute format('drop trigger if exists trg_touch_%1$s on a3.%1$s', t);
    execute format('create trigger trg_touch_%1$s before update on a3.%1$s for each row execute function a3.touch_updated_at()', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Row-level security: every row is scoped to its owner
-- ---------------------------------------------------------------------------
create or replace function a3.current_user_id()
returns uuid language sql stable as $$
  select id from a3.users where auth_uid = auth.uid();
$$;

do $$
declare t text;
begin
  foreach t in array array[
    'conversations','messages','tasks','subtasks','calendar_events','meetings',
    'reminders','emails','notes','user_memories','automations','automation_steps',
    'automation_executions','notifications','activity_logs','connected_accounts'
  ]
  loop
    execute format('alter table a3.%I enable row level security', t);
    execute format('drop policy if exists %I_owner on a3.%I', t, t);
    execute format(
      'create policy %I_owner on a3.%I for all to authenticated using (user_id = a3.current_user_id()) with check (user_id = a3.current_user_id())',
      t, t
    );
  end loop;
end $$;

alter table a3.users enable row level security;
drop policy if exists users_self on a3.users;
create policy users_self on a3.users for all to authenticated
  using (auth_uid = auth.uid()) with check (auth_uid = auth.uid());

alter table a3.user_profiles enable row level security;
drop policy if exists user_profiles_owner on a3.user_profiles;
create policy user_profiles_owner on a3.user_profiles for all to authenticated
  using (user_id = a3.current_user_id()) with check (user_id = a3.current_user_id());

-- Grants for the authenticated role
grant usage on schema a3 to authenticated;
grant all on all tables in schema a3 to authenticated;
grant execute on all functions in schema a3 to authenticated;
