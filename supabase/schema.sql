-- ============================================================
-- 駒モン — Supabase Schema
-- ============================================================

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
-- Basic Auth で CF Pages 全体を保護しているため、
-- anon キーの公開リスクは限定的。
-- シンプルに全操作を anon から許可する。
-- ============================================================
alter table rooms enable row level security;

create policy "rooms_select"
  on rooms for select using (true);

create policy "rooms_insert"
  on rooms for insert with check (true);

create policy "rooms_update"
  on rooms for update using (true) with check (true);

-- ============================================================
-- Realtime: rooms テーブルの変更を配信
-- Supabase ダッシュボード → Database → Replication で
-- rooms テーブルにチェックを入れるか、下記 SQL を実行：
-- ============================================================
alter publication supabase_realtime add table rooms;

-- ============================================================
-- 古いルームの削除（24時間以上前のもの）
-- Supabase の pg_cron 拡張または Edge Function スケジューラで定期実行:
--
-- select cron.schedule(
--   'cleanup-old-rooms',
--   '0 * * * *',   -- 毎時0分
--   $$ delete from rooms where created_at < now() - interval '24 hours' $$
-- );
-- ============================================================
