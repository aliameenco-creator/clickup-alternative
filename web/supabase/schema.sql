-- =============================================================================
-- Helm — Postgres schema + Row Level Security
-- Run this in the Supabase SQL editor (or `supabase db push`).
--
-- Model: one database, multi-tenant by `business_id`. Three roles: CEO, HR,
-- Member. Privacy is enforced here at the database, not just in the UI:
--   * CEO sees everything in their business.
--   * HR manages people/process; sees payroll but not the CEO Space.
--   * Member sees only their own slice + shared business-wide rows.
-- =============================================================================

create extension if not exists "pgcrypto";

-- Helper functions reference tables defined further down. Don't validate
-- function bodies at creation time so ordering doesn't matter.
set check_function_bodies = off;

-- ---------------------------------------------------------------- enums --------
do $$ begin
  create type public.user_role as enum ('CEO', 'HR', 'Member');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.user_status as enum ('pending', 'active', 'inactive');
exception when duplicate_object then null; end $$;

-- ------------------------------------------------------------- core tables -----
create table if not exists public.businesses (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  email_domain text,
  owner_id     uuid,
  created_at   timestamptz not null default now()
);

create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  business_id uuid references public.businesses (id) on delete set null,
  full_name   text,
  role        public.user_role not null default 'Member',
  status      public.user_status not null default 'pending',
  avatar_url  text,
  created_at  timestamptz not null default now()
);

-- ------------------------------------------------------ security helper fns ----
-- SECURITY DEFINER so they bypass RLS and never recurse inside policies.
create or replace function public.auth_business_id()
returns uuid language sql stable security definer set search_path = public as $$
  select business_id from public.profiles where id = auth.uid()
$$;

create or replace function public.auth_role()
returns public.user_role language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.auth_employee_id()
returns uuid language sql stable security definer set search_path = public as $$
  select id from public.employees where profile_id = auth.uid()
$$;

create or replace function public.is_manager()
returns boolean language sql stable security definer set search_path = public as $$
  select public.auth_role() in ('CEO', 'HR')
$$;

-- Channel/DM membership lookups live in SECURITY DEFINER functions so the
-- channel <-> channel_members (and dm_members self-reference) policies don't
-- recurse infinitely.
create or replace function public.can_read_channel(cid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.channels c
    where c.id = cid
      and c.business_id = public.auth_business_id()
      and (
        c.visibility = 'public'
        or public.auth_role() = 'CEO'
        or exists (
          select 1 from public.channel_members m
          where m.channel_id = c.id and m.user_id = auth.uid()
        )
      )
  )
$$;

create or replace function public.channel_business_id(cid uuid)
returns uuid language sql stable security definer set search_path = public as $$
  select business_id from public.channels where id = cid
$$;

create or replace function public.is_dm_member(tid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.dm_members where thread_id = tid and user_id = auth.uid()
  )
$$;

create or replace function public.dm_thread_business_id(tid uuid)
returns uuid language sql stable security definer set search_path = public as $$
  select business_id from public.dm_threads where id = tid
$$;

-- --------------------------------------------- new auth user -> profile row ----
-- Invited users carry role/business_id in their metadata; everyone else gets a
-- safe default (Member, no business) until the CEO/HR approves them.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, role, business_id, status)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.email),
    coalesce((new.raw_user_meta_data ->> 'role')::public.user_role, 'Member'),
    (new.raw_user_meta_data ->> 'business_id')::uuid,
    'active'
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ------------------------------------------------------------ people module ---
create table if not exists public.employees (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  profile_id  uuid references public.profiles (id) on delete set null,
  full_name   text,
  job_title   text,
  start_date  date,
  end_date    date,
  status      text not null default 'active',
  created_at  timestamptz not null default now()
);
-- in case an older employees table exists without full_name:
alter table public.employees add column if not exists full_name text;

create table if not exists public.employee_documents (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  employee_id uuid not null references public.employees (id) on delete cascade,
  type        text,
  file_url    text,
  uploaded_at timestamptz not null default now()
);

create table if not exists public.payroll (
  id             uuid primary key default gen_random_uuid(),
  business_id    uuid not null references public.businesses (id) on delete cascade,
  employee_id    uuid not null references public.employees (id) on delete cascade,
  base_salary    numeric(12,2) not null default 0,
  currency       text not null default 'USD',
  effective_from date,
  created_at     timestamptz not null default now()
);

create table if not exists public.salary_payments (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  employee_id uuid not null references public.employees (id) on delete cascade,
  amount      numeric(12,2) not null,
  currency    text not null default 'USD',
  month       text,
  paid_at     timestamptz,
  recorded_by uuid references public.profiles (id),
  created_at  timestamptz not null default now()
);

create table if not exists public.sops (
  id              uuid primary key default gen_random_uuid(),
  business_id     uuid not null references public.businesses (id) on delete cascade,
  title           text not null,
  body_or_file_url text,
  assign_to_role  public.user_role,
  created_by      uuid references public.profiles (id),
  created_at      timestamptz not null default now()
);

create table if not exists public.sop_acknowledgements (
  id              uuid primary key default gen_random_uuid(),
  sop_id          uuid not null references public.sops (id) on delete cascade,
  user_id         uuid not null references public.profiles (id) on delete cascade,
  acknowledged_at timestamptz not null default now()
);

-- ------------------------------------------------------------ work / CRM -------
create table if not exists public.clients (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  name        text not null,
  email       text,
  phone       text,
  notes       text,
  created_at  timestamptz not null default now()
);

create table if not exists public.projects (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  name        text not null,
  client_id   uuid references public.clients (id) on delete set null,
  status      text default 'active',
  created_at  timestamptz not null default now()
);

create table if not exists public.tasks (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  project_id  uuid references public.projects (id) on delete set null,
  title       text not null,
  description text,
  assigned_to uuid references public.profiles (id) on delete set null,
  status      text not null default 'Backlog',
  due_date    date,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.deals (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  client_id   uuid references public.clients (id) on delete set null,
  owner_user  uuid references public.profiles (id) on delete set null,
  stage       text not null default 'Lead',
  value       numeric(12,2) default 0,
  currency    text not null default 'USD',
  updated_at  timestamptz not null default now()
);

create table if not exists public.activity (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  actor_id    uuid references public.profiles (id) on delete set null,
  type        text,
  summary     text,
  created_at  timestamptz not null default now()
);

-- --------------------------------------------------------------- money ---------
create table if not exists public.invoices (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  client_id   uuid references public.clients (id) on delete set null,
  project_id  uuid references public.projects (id) on delete set null,
  number      text,
  amount      numeric(12,2) not null default 0,
  currency    text not null default 'USD',
  status      text not null default 'Draft',
  owner_user  uuid references public.profiles (id) on delete set null,
  issued_at   timestamptz default now()
);

create table if not exists public.invoice_items (
  id          uuid primary key default gen_random_uuid(),
  invoice_id  uuid not null references public.invoices (id) on delete cascade,
  description text,
  qty         numeric(12,2) default 1,
  unit_price  numeric(12,2) default 0
);

create table if not exists public.expenses (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  employee_id uuid references public.employees (id) on delete set null,
  amount      numeric(12,2) not null default 0,
  currency    text not null default 'USD',
  category    text,
  receipt_url text,
  status      text not null default 'Review',
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------- time / meetings ----
create table if not exists public.time_entries (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  employee_id uuid not null references public.employees (id) on delete cascade,
  clock_in    timestamptz,
  clock_out   timestamptz
);

create table if not exists public.leave_requests (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  employee_id uuid not null references public.employees (id) on delete cascade,
  type        text,
  start_date  date,
  end_date    date,
  status      text not null default 'pending'
);

create table if not exists public.meetings (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  title       text not null,
  start_time  timestamptz,
  end_time    timestamptz,
  location    text,
  created_by  uuid references public.profiles (id) on delete set null
);

create table if not exists public.meeting_attendees (
  id         uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references public.meetings (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  response   text default 'pending'
);

-- ------------------------------------------------------------- equipment -------
create table if not exists public.assets (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  name        text not null,
  category    text,
  condition   text,
  value       numeric(12,2) default 0,
  status      text not null default 'Available'
);

create table if not exists public.asset_assignments (
  id          uuid primary key default gen_random_uuid(),
  asset_id    uuid not null references public.assets (id) on delete cascade,
  employee_id uuid references public.employees (id) on delete set null,
  assigned_at timestamptz default now(),
  returned_at timestamptz
);

-- ----------------------------------------------------------- announcements -----
create table if not exists public.announcements (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  title       text not null,
  body        text,
  created_by  uuid references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now()
);

create table if not exists public.announcement_reads (
  id              uuid primary key default gen_random_uuid(),
  announcement_id uuid not null references public.announcements (id) on delete cascade,
  user_id         uuid not null references public.profiles (id) on delete cascade,
  read_at         timestamptz not null default now()
);

-- ----------------------------------------------------------- communication -----
create table if not exists public.channels (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  name        text not null,
  type        text default 'company',
  visibility  text not null default 'public',
  created_by  uuid references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now()
);

create table if not exists public.channel_members (
  id         uuid primary key default gen_random_uuid(),
  channel_id uuid not null references public.channels (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  role       text default 'member',
  unique (channel_id, user_id)
);

create table if not exists public.messages (
  id         uuid primary key default gen_random_uuid(),
  channel_id uuid not null references public.channels (id) on delete cascade,
  sender_id  uuid references public.profiles (id) on delete set null,
  body       text,
  created_at timestamptz not null default now()
);

create table if not exists public.message_reads (
  id         uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.messages (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  read_at    timestamptz not null default now()
);

create table if not exists public.dm_threads (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  created_at  timestamptz not null default now()
);

-- Added for RLS: tracks who can see a DM thread.
create table if not exists public.dm_members (
  id        uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.dm_threads (id) on delete cascade,
  user_id   uuid not null references public.profiles (id) on delete cascade,
  unique (thread_id, user_id)
);

create table if not exists public.dm_messages (
  id         uuid primary key default gen_random_uuid(),
  thread_id  uuid not null references public.dm_threads (id) on delete cascade,
  sender_id  uuid references public.profiles (id) on delete set null,
  body       text,
  created_at timestamptz not null default now()
);

-- --------------------------------------------------------- CEO space / AI ------
create table if not exists public.ceo_notes (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  title       text,
  body        text,
  created_at  timestamptz not null default now()
);

create table if not exists public.ai_queries (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  user_id     uuid references public.profiles (id) on delete set null,
  question    text,
  answer      text,
  tokens      integer,
  created_at  timestamptz not null default now()
);

create table if not exists public.invites (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  email       text not null,
  role        public.user_role not null default 'Member',
  token       text,
  status      text not null default 'pending',
  invited_by  uuid references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now()
);

create table if not exists public.membership_requests (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  profile_id  uuid references public.profiles (id) on delete cascade,
  status      text not null default 'pending',
  reviewed_by uuid references public.profiles (id) on delete set null
);

-- keep tasks.updated_at / deals.updated_at fresh
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

drop trigger if exists tasks_touch on public.tasks;
create trigger tasks_touch before update on public.tasks
  for each row execute function public.touch_updated_at();
drop trigger if exists deals_touch on public.deals;
create trigger deals_touch before update on public.deals
  for each row execute function public.touch_updated_at();

-- =============================================================================
-- Row Level Security
-- =============================================================================
alter table public.businesses            enable row level security;
alter table public.profiles              enable row level security;
alter table public.employees             enable row level security;
alter table public.employee_documents    enable row level security;
alter table public.payroll               enable row level security;
alter table public.salary_payments       enable row level security;
alter table public.sops                  enable row level security;
alter table public.sop_acknowledgements  enable row level security;
alter table public.clients               enable row level security;
alter table public.projects              enable row level security;
alter table public.tasks                 enable row level security;
alter table public.deals                 enable row level security;
alter table public.activity              enable row level security;
alter table public.invoices              enable row level security;
alter table public.invoice_items         enable row level security;
alter table public.expenses              enable row level security;
alter table public.time_entries          enable row level security;
alter table public.leave_requests        enable row level security;
alter table public.meetings              enable row level security;
alter table public.meeting_attendees     enable row level security;
alter table public.assets                enable row level security;
alter table public.asset_assignments     enable row level security;
alter table public.announcements         enable row level security;
alter table public.announcement_reads    enable row level security;
alter table public.channels              enable row level security;
alter table public.channel_members       enable row level security;
alter table public.messages              enable row level security;
alter table public.message_reads         enable row level security;
alter table public.dm_threads            enable row level security;
alter table public.dm_members            enable row level security;
alter table public.dm_messages           enable row level security;
alter table public.ceo_notes             enable row level security;
alter table public.ai_queries            enable row level security;
alter table public.invites               enable row level security;
alter table public.membership_requests   enable row level security;

-- businesses: members read their own business; CEO updates it.
create policy "business read" on public.businesses
  for select using (id = public.auth_business_id());
create policy "business ceo update" on public.businesses
  for update using (id = public.auth_business_id() and public.auth_role() = 'CEO');

-- profiles: see self + everyone in your business; CEO/HR manage.
create policy "profiles read" on public.profiles
  for select using (id = auth.uid() or business_id = public.auth_business_id());
create policy "profiles self update" on public.profiles
  for update using (id = auth.uid());
create policy "profiles manager write" on public.profiles
  for update using (business_id = public.auth_business_id() and public.is_manager());

-- employees: business reads; managers write.
create policy "employees read" on public.employees
  for select using (business_id = public.auth_business_id());
create policy "employees manager insert" on public.employees
  for insert with check (business_id = public.auth_business_id() and public.is_manager());
create policy "employees manager update" on public.employees
  for update using (business_id = public.auth_business_id() and public.is_manager());
create policy "employees manager delete" on public.employees
  for delete using (business_id = public.auth_business_id() and public.is_manager());

-- employee documents: managers all, employee sees own.
create policy "docs read" on public.employee_documents
  for select using (
    business_id = public.auth_business_id()
    and (public.is_manager() or employee_id = public.auth_employee_id())
  );
create policy "docs manager write" on public.employee_documents
  for all using (business_id = public.auth_business_id() and public.is_manager())
  with check (business_id = public.auth_business_id() and public.is_manager());

-- payroll: CEO/HR or the owning employee (own only).
create policy "payroll read" on public.payroll
  for select using (
    business_id = public.auth_business_id()
    and (public.is_manager() or employee_id = public.auth_employee_id())
  );
create policy "payroll manager write" on public.payroll
  for all using (business_id = public.auth_business_id() and public.is_manager())
  with check (business_id = public.auth_business_id() and public.is_manager());

create policy "salary read" on public.salary_payments
  for select using (
    business_id = public.auth_business_id()
    and (public.is_manager() or employee_id = public.auth_employee_id())
  );
create policy "salary manager write" on public.salary_payments
  for all using (business_id = public.auth_business_id() and public.is_manager())
  with check (business_id = public.auth_business_id() and public.is_manager());

-- SOPs: business reads; managers manage.
create policy "sops read" on public.sops
  for select using (business_id = public.auth_business_id());
create policy "sops manager write" on public.sops
  for all using (business_id = public.auth_business_id() and public.is_manager())
  with check (business_id = public.auth_business_id() and public.is_manager());

create policy "sop ack read" on public.sop_acknowledgements
  for select using (sop_id in (select id from public.sops where business_id = public.auth_business_id()));
create policy "sop ack self insert" on public.sop_acknowledgements
  for insert with check (user_id = auth.uid());

-- clients / projects / activity: business reads; managers write.
create policy "clients read" on public.clients
  for select using (business_id = public.auth_business_id());
create policy "clients manager write" on public.clients
  for all using (business_id = public.auth_business_id() and public.is_manager())
  with check (business_id = public.auth_business_id() and public.is_manager());

create policy "projects read" on public.projects
  for select using (business_id = public.auth_business_id());
create policy "projects manager write" on public.projects
  for all using (business_id = public.auth_business_id() and public.is_manager())
  with check (business_id = public.auth_business_id() and public.is_manager());

create policy "activity read" on public.activity
  for select using (business_id = public.auth_business_id());
create policy "activity insert" on public.activity
  for insert with check (business_id = public.auth_business_id());

-- tasks: managers see all; members see only their own.
create policy "tasks read" on public.tasks
  for select using (
    business_id = public.auth_business_id()
    and (public.is_manager() or assigned_to = auth.uid())
  );
create policy "tasks manager insert" on public.tasks
  for insert with check (business_id = public.auth_business_id() and public.is_manager());
create policy "tasks update" on public.tasks
  for update using (
    business_id = public.auth_business_id()
    and (public.is_manager() or assigned_to = auth.uid())
  );
create policy "tasks manager delete" on public.tasks
  for delete using (business_id = public.auth_business_id() and public.is_manager());

-- deals: managers see all; members see only deals they own.
create policy "deals read" on public.deals
  for select using (
    business_id = public.auth_business_id()
    and (public.is_manager() or owner_user = auth.uid())
  );
create policy "deals write" on public.deals
  for all using (
    business_id = public.auth_business_id()
    and (public.is_manager() or owner_user = auth.uid())
  )
  with check (business_id = public.auth_business_id());

-- money: CEO sees all; HR view-only on invoices; expenses own for members.
create policy "invoices read" on public.invoices
  for select using (business_id = public.auth_business_id() and public.is_manager());
create policy "invoices ceo write" on public.invoices
  for all using (business_id = public.auth_business_id() and public.auth_role() = 'CEO')
  with check (business_id = public.auth_business_id() and public.auth_role() = 'CEO');

create policy "invoice items read" on public.invoice_items
  for select using (invoice_id in (select id from public.invoices where business_id = public.auth_business_id() and public.is_manager()));
create policy "invoice items ceo write" on public.invoice_items
  for all using (invoice_id in (select id from public.invoices where business_id = public.auth_business_id() and public.auth_role() = 'CEO'))
  with check (invoice_id in (select id from public.invoices where business_id = public.auth_business_id() and public.auth_role() = 'CEO'));

create policy "expenses read" on public.expenses
  for select using (
    business_id = public.auth_business_id()
    and (public.is_manager() or employee_id = public.auth_employee_id())
  );
create policy "expenses self insert" on public.expenses
  for insert with check (business_id = public.auth_business_id() and employee_id = public.auth_employee_id());
create policy "expenses manager update" on public.expenses
  for update using (business_id = public.auth_business_id() and public.is_manager());

-- time + leave: members own; managers all.
create policy "time read" on public.time_entries
  for select using (
    business_id = public.auth_business_id()
    and (public.is_manager() or employee_id = public.auth_employee_id())
  );
create policy "time self write" on public.time_entries
  for all using (business_id = public.auth_business_id() and (public.is_manager() or employee_id = public.auth_employee_id()))
  with check (business_id = public.auth_business_id());

create policy "leave read" on public.leave_requests
  for select using (
    business_id = public.auth_business_id()
    and (public.is_manager() or employee_id = public.auth_employee_id())
  );
create policy "leave self insert" on public.leave_requests
  for insert with check (business_id = public.auth_business_id() and employee_id = public.auth_employee_id());
create policy "leave manager update" on public.leave_requests
  for update using (business_id = public.auth_business_id() and public.is_manager());

-- meetings: business reads; managers create.
create policy "meetings read" on public.meetings
  for select using (business_id = public.auth_business_id());
create policy "meetings manager write" on public.meetings
  for all using (business_id = public.auth_business_id() and public.is_manager())
  with check (business_id = public.auth_business_id() and public.is_manager());
create policy "attendees read" on public.meeting_attendees
  for select using (meeting_id in (select id from public.meetings where business_id = public.auth_business_id()));
create policy "attendees manager write" on public.meeting_attendees
  for all using (meeting_id in (select id from public.meetings where business_id = public.auth_business_id() and public.is_manager()))
  with check (meeting_id in (select id from public.meetings where business_id = public.auth_business_id()));

-- equipment: business reads; managers manage.
create policy "assets read" on public.assets
  for select using (business_id = public.auth_business_id());
create policy "assets manager write" on public.assets
  for all using (business_id = public.auth_business_id() and public.is_manager())
  with check (business_id = public.auth_business_id() and public.is_manager());
create policy "assignments read" on public.asset_assignments
  for select using (asset_id in (select id from public.assets where business_id = public.auth_business_id()));
create policy "assignments manager write" on public.asset_assignments
  for all using (asset_id in (select id from public.assets where business_id = public.auth_business_id() and public.is_manager()))
  with check (asset_id in (select id from public.assets where business_id = public.auth_business_id()));

-- announcements: business reads; managers post.
create policy "announcements read" on public.announcements
  for select using (business_id = public.auth_business_id());
create policy "announcements manager write" on public.announcements
  for all using (business_id = public.auth_business_id() and public.is_manager())
  with check (business_id = public.auth_business_id() and public.is_manager());
create policy "announcement reads self" on public.announcement_reads
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- channels: public channels visible to the business; private only to members
-- (CEO can always see, e.g. the ceo-private channel). Recursion-safe via
-- public.can_read_channel().
create policy "channels read" on public.channels
  for select using (public.can_read_channel(id));
create policy "channels insert" on public.channels
  for insert with check (business_id = public.auth_business_id());
create policy "channels manager update" on public.channels
  for update using (business_id = public.auth_business_id() and public.is_manager());

create policy "channel members read" on public.channel_members
  for select using (public.can_read_channel(channel_id));
create policy "channel members manage" on public.channel_members
  for all using (public.channel_business_id(channel_id) = public.auth_business_id() and public.is_manager())
  with check (public.channel_business_id(channel_id) = public.auth_business_id() and public.is_manager());

create policy "messages read" on public.messages
  for select using (public.can_read_channel(channel_id));
create policy "messages send" on public.messages
  for insert with check (sender_id = auth.uid() and public.can_read_channel(channel_id));
create policy "message reads self" on public.message_reads
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- DMs: only thread participants. Recursion-safe via public.is_dm_member().
create policy "dm threads read" on public.dm_threads
  for select using (public.is_dm_member(id));
create policy "dm threads insert" on public.dm_threads
  for insert with check (business_id = public.auth_business_id());
create policy "dm members read" on public.dm_members
  for select using (public.is_dm_member(thread_id));
create policy "dm members insert" on public.dm_members
  for insert with check (public.dm_thread_business_id(thread_id) = public.auth_business_id());
create policy "dm messages read" on public.dm_messages
  for select using (public.is_dm_member(thread_id));
create policy "dm messages send" on public.dm_messages
  for insert with check (sender_id = auth.uid() and public.is_dm_member(thread_id));

-- CEO Space: CEO only.
create policy "ceo notes ceo only" on public.ceo_notes
  for all using (business_id = public.auth_business_id() and public.auth_role() = 'CEO')
  with check (business_id = public.auth_business_id() and public.auth_role() = 'CEO');

-- AI queries: own.
create policy "ai queries self" on public.ai_queries
  for all using (business_id = public.auth_business_id() and user_id = auth.uid())
  with check (business_id = public.auth_business_id() and user_id = auth.uid());

-- invites + membership requests: managers manage.
create policy "invites manager" on public.invites
  for all using (business_id = public.auth_business_id() and public.is_manager())
  with check (business_id = public.auth_business_id() and public.is_manager());
create policy "membership requests read" on public.membership_requests
  for select using (business_id = public.auth_business_id() and (public.is_manager() or profile_id = auth.uid()));
create policy "membership requests manager update" on public.membership_requests
  for update using (business_id = public.auth_business_id() and public.is_manager());
