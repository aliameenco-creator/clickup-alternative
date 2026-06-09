-- Enable Postgres realtime broadcasts for chat tables so messages appear
-- live without a refresh. Idempotent.
do $$ begin
  alter publication supabase_realtime add table public.messages;
exception when duplicate_object then null; end $$;

do $$ begin
  alter publication supabase_realtime add table public.dm_messages;
exception when duplicate_object then null; end $$;
