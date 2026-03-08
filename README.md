  完成した構成

  komamon/
  ├── functions/_middleware.ts    # CF Pages Basic Auth
  ├── src/
  │   ├── game/
  │   │   ├── types.ts            # 全TypeScript型
  │   │   ├── constants.ts        # 定数・駒情報
  │   │   ├── moves.ts            # 移動計算（純粋関数）
  │   │   └── reducer.ts          # ゲーム状態reducer
  │   ├── lib/
  │   │   ├── supabase.ts         # Supabaseクライアント
  │   │   └── playerToken.ts      # localStorage UUID管理
  │   ├── hooks/
  │   │   ├── useRoom.ts          # ルーム作成・参加
  │   │   └── useGameSync.ts      # Realtime購読
  │   └── components/
  │       ├── LobbyPage.tsx       # ルーム作成/参加UI
  │       ├── WaitingRoom.tsx     # 相手待ち画面
  │       ├── GamePage.tsx        # ゲーム全体オーケストレーター
  │       ├── Board / Cell / Piece / StatusBar / ActionPanel / ...
  └── supabase/schema.sql         # DBスキーマ

  デプロイ手順

  1. Supabase設定
  - プロジェクト作成 → supabase/schema.sql を実行
  - Database → Replication で rooms テーブルのRealtime有効化

  2. 環境変数設定
  VITE_SUPABASE_URL=https://xxx.supabase.co
  VITE_SUPABASE_ANON_KEY=eyJ...

  3. CF Pagesデプロイ
  - GitHubにpush → CF Pagesと接続
  - ビルドコマンド: bun run build、出力: dist/
  - 環境変数を同じく設定

  主要な設計判断:
  - ゲームロジックは純粋関数 (moves.ts) と reducer に完全分離
  - Supabaseへの同期はターン終了時のみ（途中状態はローカル）
  - Realtimeの自己エコーは updated_at の ref で除去
