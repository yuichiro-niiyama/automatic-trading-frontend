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
│   └── audit/page.tsx      # 監査ログ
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
  │                          ├─ GET /api/paper/positions→│
  │                          │←── JSON responses ──────┤
  │←── render ──────────────┤                          │
  │                          │                          │
  ├─ user action ────────────┤                          │
  │                          ├─ POST /api/paper/orders →│
  │                          │←── response ────────────┤
  │←── alert/refresh ───────┤                          │
```

## 状態管理

- 各ページ独立した `useState` + `useEffect` でデータフェッチ
- API 呼出はすべて `src/lib/api.ts` の `api` オブジェクト経由
- グローバル状態管理なし（ページ間のデータ共有不要のため）

## スタイリング

- Tailwind CSS ダークテーマ
- 背景: `bg-gray-950`（body）, `bg-gray-900`（カード）
- テキスト: `text-white`（見出し）, `text-gray-300/400/500`（補足）
- アクセント: `text-green-400`（利益）, `text-red-400`（損失）, `text-blue-400`（情報）
