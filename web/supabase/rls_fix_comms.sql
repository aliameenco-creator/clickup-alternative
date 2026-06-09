-- Fix: break infinite recursion between channel/DM policies by moving the
-- membership lookups into SECURITY DEFINER functions (which bypass RLS).
-- Idempotent: safe to run more than once. Already folded into schema.sql.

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

-- channels
drop policy if exists "channels read" on public.channels;
create policy "channels read" on public.channels
  for select using (public.can_read_channel(id));

-- channel_members
drop policy if exists "channel members read" on public.channel_members;
create policy "channel members read" on public.channel_members
  for select using (public.can_read_channel(channel_id));

drop policy if exists "channel members manage" on public.channel_members;
create policy "channel members manage" on public.channel_members
  for all using (public.channel_business_id(channel_id) = public.auth_business_id() and public.is_manager())
  with check (public.channel_business_id(channel_id) = public.auth_business_id() and public.is_manager());

-- messages
drop policy if exists "messages read" on public.messages;
create policy "messages read" on public.messages
  for select using (public.can_read_channel(channel_id));

drop policy if exists "messages send" on public.messages;
create policy "messages send" on public.messages
  for insert with check (sender_id = auth.uid() and public.can_read_channel(channel_id));

-- dm threads / members / messages
drop policy if exists "dm threads read" on public.dm_threads;
create policy "dm threads read" on public.dm_threads
  for select using (public.is_dm_member(id));

drop policy if exists "dm members read" on public.dm_members;
create policy "dm members read" on public.dm_members
  for select using (public.is_dm_member(thread_id));

drop policy if exists "dm members insert" on public.dm_members;
create policy "dm members insert" on public.dm_members
  for insert with check (public.dm_thread_business_id(thread_id) = public.auth_business_id());

drop policy if exists "dm messages read" on public.dm_messages;
create policy "dm messages read" on public.dm_messages
  for select using (public.is_dm_member(thread_id));

drop policy if exists "dm messages send" on public.dm_messages;
create policy "dm messages send" on public.dm_messages
  for insert with check (sender_id = auth.uid() and public.is_dm_member(thread_id));
