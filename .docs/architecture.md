# フロントエンドアーキテクチャ

## 技術スタック

- Next.js 16.2 (App Router, Turbopack)
- TypeScript
- Tailwind CSS v4
- Docker (standalone 出力)

## ディレクトリ構成

```
src/
├── app/                    # App Router ページ群
│   ├── layout.tsx          # ルートレイアウト（Sidebar + main）
│   ├── globals.css         # Tailwind グローバルスタイル
│   ├── page.tsx            # ダッシュボード
│   ├── orders/page.tsx     # 注文管理
│   ├── positions/page.tsx  # 保有ポジション
│   ├── watchlist/page.tsx  # 監視銘柄
│   ├── pnl/page.tsx        # 損益レポート
│   ├── backtest/page.tsx   # バックテスト
│   ├── audit/page.tsx      # 監査ログ
│   └── system-settings/    # システム設定（証券会社・市場・通貨）
├── components/
│   └── Sidebar.tsx          # サイドバーナビゲーション
└── lib/
    ├── api.ts               # API クライアント
    └── types.ts             # TypeScript 型定義
```

## データフロー

```
Browser                    Next.js                    FastAPI
  │                          │                          │
  ├─ page load ──────────────┤                          │
  │                          ├─ GET /api/bot/status ───→│
  │                          ├─ GET /api/pnl/today ────→│
  │                          ├─ GET /api/trading/positions→│
  │                          │←── JSON responses ──────┤
  │←── render ──────────────┤                          │
  │                          │                          │
  ├─ user action ────────────┤                          │
  │                          ├─ POST /api/trading/orders →│
  │                          │←── response ────────────┤
  │←── alert/refresh ───────┤                          │
```

## API クライアント

- すべて `src/lib/api.ts` の `api` オブジェクト経由
- 取引系は `/trading/*`（旧 `/paper/*` から移行済み）
- システム設定は `GET/PATCH /system/settings`
- Broker 診断は `/broker/status`, `/broker/account` 等（positions/orders は trading 側）

## 表示ルール

- 注文日時: `create_time` / `updated_time` を JST 表示、ET 併記
- 資産総額・預り金: 小数第2位四捨五入（`formatMoney2`）
- ポジション画面: 「moomooと同期」→「更新」（`POST /trading/sync-positions`）

## 状態管理

- 各ページ独立した `useState` + `useEffect` でデータフェッチ
- グローバル状態管理なし（ページ間のデータ共有不要のため）

## スタイリング

- Tailwind CSS ダークテーマ
- 背景: `bg-gray-950`（body）, `bg-gray-900`（カード）
- テキスト: `text-white`（見出し）, `text-gray-300/400/500`（補足）
- アクセント: `text-green-400`（利益）, `text-red-400`（損失）, `text-blue-400`（情報）

## 関連ドキュメント

- `.docs/api-usage.md` — ページ別 API 利用マップ
- バックエンド `.docs/api-spec.md` — API 仕様の正
