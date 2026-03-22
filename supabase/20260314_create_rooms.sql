-- rooms テーブル
create table if not exists rooms (
  id             uuid        primary key default gen_random_uuid(),
  code           char(4)     not null unique,
  player1_token  text        not null,
  player2_token  text,
  game_state     jsonb       not null,
  status         text        not null default 'waiting'
                             check (status in ('waiting','playing','finished')),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- ルームコードの高速検索用インデックス
create index if not exists rooms_code_idx on rooms (code);

-- updated_at を自動更新するトリガー
create or replace function touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger rooms_updated_at
  before update on rooms
  for each row execute procedure touch_updated_at();

-- ============================================================
-- Row Level Security
-- ⚠️ SECURITY WARNING: The policies below are INSECURE!
-- These are placeholder policies for initial setup only.
--
-- REQUIRED: Apply secure-policies.sql after running this file!
-- ============================================================
alter table rooms enable row level security;

create policy "rooms_select"
  on rooms for select using (true);

create policy "rooms_insert"
  on rooms for insert with check (true);

create policy "rooms_update"
  on rooms for update using (true) with check (true);

-- Realtime: rooms テーブルの変更を配信
alter publication supabase_realtime add table rooms;
