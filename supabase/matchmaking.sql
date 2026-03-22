-- ============================================================
-- Matchmaking table for online battle
-- ============================================================

-- matchmaking_queue テーブル
create table if not exists matchmaking_queue (
  id             uuid        primary key default gen_random_uuid(),
  player_token   text        not null unique,
  room_id        uuid        references rooms(id) on delete cascade,
  status         text        not null default 'searching'
                             check (status in ('searching','matched','expired')),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- 検索中のプレイヤーを素早く見つけるためのインデックス
create index if not exists matchmaking_status_idx on matchmaking_queue (status, created_at);

-- updated_at を自動更新するトリガー
create trigger matchmaking_updated_at
  before update on matchmaking_queue
  for each row execute procedure touch_updated_at();

-- ============================================================
-- Row Level Security
-- ============================================================
alter table matchmaking_queue enable row level security;

create policy "matchmaking_select"
  on matchmaking_queue for select using (true);

create policy "matchmaking_insert"
  on matchmaking_queue for insert with check (true);

create policy "matchmaking_update"
  on matchmaking_queue for update using (true) with check (true);

create policy "matchmaking_delete"
  on matchmaking_queue for delete using (true);

-- ============================================================
-- Realtime: matchmaking_queue テーブルの変更を配信
-- ============================================================
alter publication supabase_realtime add table matchmaking_queue;

-- ============================================================
-- 古いエントリの削除（5分以上前のもの）
-- ============================================================
