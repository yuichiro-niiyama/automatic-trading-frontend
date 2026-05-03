@AGENTS.md

# automatic-trading-frontend

自動売買システムの管理 UI（Next.js 16 App Router + TypeScript + Tailwind CSS v4）。

## 起動方法

```bash
# 開発
npm run dev                  # http://localhost:3000

# 本番（Docker Compose）
docker compose up -d --build # http://localhost:3000
```

## バックエンド連携

- API ベース URL: `http://localhost:8000/api`（`NEXT_PUBLIC_API_URL` で設定）
- API クライアント: `src/lib/api.ts`（`api.xxx()` で全エンドポイント呼出）
- 型定義: `src/lib/types.ts`
- Swagger 確認用: http://localhost:8000/api/docs

## ディレクトリ構成

```
src/
├── app/                    # App Router
│   ├── page.tsx            # ダッシュボード（Bot状態・損益・緊急停止）
│   ├── orders/page.tsx     # 注文管理（発注・一覧・取消・同期）
│   ├── positions/page.tsx  # 保有ポジション（建玉・資金・全決済）
│   ├── watchlist/page.tsx  # 監視銘柄（追加・削除・有効切替）
│   ├── pnl/page.tsx        # 損益レポート（期間別・銘柄別・戦略別）
│   ├── backtest/page.tsx   # バックテスト（単一実行・パラメータ比較）
│   └── audit/page.tsx      # 監査ログ（イベント種別フィルタ）
├── components/
│   └── Sidebar.tsx          # サイドバーナビゲーション
└── lib/
    ├── api.ts               # 全 API 呼出のラッパー関数
    └── types.ts             # API レスポンスの型定義
```

## コーディング規約

- UI テキストは**すべて日本語**
- ページは `"use client"` クライアントコンポーネント
- API 呼出は必ず `src/lib/api.ts` の `api` オブジェクト経由
- 型は `src/lib/types.ts` から import
- スタイリングは Tailwind CSS（ダークテーマ `bg-gray-900/950` 系）
- ビルド確認: `npm run build`
- Docker ビルド: `docker compose build`
