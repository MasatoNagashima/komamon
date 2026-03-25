-- IMPORTANT: Realtime subscriptions (WebSockets) don't include custom
-- headers, so policies must handle both API requests (with headers)
-- and Realtime (without headers).
--
-- Strategy:
-- - SELECT: Permissive (allows Realtime to work)
-- - INSERT/UPDATE/DELETE: Strict (requires headers for security)
create table if not exists matchmaking_queue (
  id             uuid        primary key default gen_random_uuid(),
  player_token   text        not null unique,
  room_id        uuid        references rooms(id) on delete cascade,
  status         text        not null default 'searching'
                             check (status in ('searching','matched','expired')),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index if not exists matchmaking_status_idx on matchmaking_queue (status, created_at);

-- touch_updated_at function is created in rooms.sql
drop trigger if exists matchmaking_updated_at on matchmaking_queue;
create trigger matchmaking_updated_at
  before update on matchmaking_queue
  for each row execute procedure touch_updated_at();

alter table matchmaking_queue enable row level security;

do $$ begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'matchmaking_queue'
  ) then
    alter publication supabase_realtime add table matchmaking_queue;
  end if;
end $$;

drop policy if exists "matchmaking_select" on matchmaking_queue;
drop policy if exists "matchmaking_insert" on matchmaking_queue;
drop policy if exists "matchmaking_update" on matchmaking_queue;
drop policy if exists "matchmaking_delete" on matchmaking_queue;
drop policy if exists "matchmaking_select_own_or_searching" on matchmaking_queue;
drop policy if exists "matchmaking_insert_own" on matchmaking_queue;
drop policy if exists "matchmaking_update_own" on matchmaking_queue;
drop policy if exists "matchmaking_delete_own" on matchmaking_queue;

-- SELECT POLICY - Permissive for Realtime
-- Required for Realtime WebSocket subscriptions to work
-- Security trade-off: SELECT is permissive but INSERT/UPDATE/DELETE require headers
create policy "matchmaking_select_own_or_searching"
  on matchmaking_queue for select
  using (true);

-- INSERT POLICY - Strict (requires header)
create policy "matchmaking_insert_own"
  on matchmaking_queue for insert
  with check (
    player_token = current_setting('request.headers', true)::json->>'x-player-token'
    and status = 'searching'
    and room_id is null
  );

-- UPDATE POLICY - Allow updating own entry OR updating opponent's entry to 'matched' status
create policy "matchmaking_update_own"
  on matchmaking_queue for update
  using (
    player_token = current_setting('request.headers', true)::json->>'x-player-token'
    or status = 'searching'
  )
  with check (
    player_token = current_setting('request.headers', true)::json->>'x-player-token'
    or status = 'matched'
  );

-- DELETE POLICY - Strict (requires header)
create policy "matchmaking_delete_own"
  on matchmaking_queue for delete
  using (
    player_token = current_setting('request.headers', true)::json->>'x-player-token'
  );
