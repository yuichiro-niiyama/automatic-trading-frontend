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
│   ├── page.tsx            # ダッシュボード（資産・ポジション概要）
│   ├── orders/page.tsx     # 注文管理（position_intent 任意指定）
│   ├── positions/page.tsx  # 保有ポジション（auto_trade トグル・同期）
│   ├── watchlist/page.tsx  # 監視銘柄
│   ├── analytics/page.tsx  # チューニング分析（突合・イベント詳細）
│   ├── strategy-sets/      # 戦略セット管理
│   ├── settings/           # Bot 設定（リスク・自動起動など）
│   ├── backtest/page.tsx   # バックテスト
│   ├── audit/page.tsx      # 監査ログ
│   └── system-settings/    # システム設定（証券会社・市場・通貨）
├── components/
│   ├── Sidebar.tsx         # サイドバーナビゲーション
│   ├── NumericInput.tsx
│   ├── OrderSizingFields.tsx
│   └── SymbolSelector.tsx
└── lib/
    ├── api.ts              # API クライアント
    ├── types.ts            # TypeScript 型定義
    ├── analyticsDetails.ts # 分析イベント details の表示整形
    ├── currency.ts
    └── orderSizing.ts
```

## データフロー

```
Browser                    Next.js                    FastAPI
  │                          │                          │
  ├─ page load ──────────────┤                          │
  │                          ├─ GET /api/bot/status ───→│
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
- ポジション更新時は `POST /trading/sync-positions` で auto_trade 行を確保してから `GET /trading/positions`
- システム設定は `GET/PATCH /system/settings`（live 切替時は `confirmed: true`）

## 表示ルール

- 注文日時: `create_time` / `updated_time` を JST 表示、ET 併記
- 資産総額・預り金: 小数第2位四捨五入（`formatMoney2`）
- 分析イベント: `details.position_intent` / `details.closed_lots` を `summarizeEventDetails` で要約表示
- 未突合建玉: `entry_broker_order_id` の末尾を表示（修復はバックエンド CLI `task analytics:repair-lots`）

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
