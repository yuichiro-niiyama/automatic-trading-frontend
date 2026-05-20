# automatic-trading-frontend

[automatic-trading](../automatic-trading) バックエンド向けの管理 UI（Next.js App Router）。

## セットアップ

```bash
# .env.local を作成（NEXT_PUBLIC_API_URL=http://localhost:8000/api 等）
npm install
npm run dev
```

http://localhost:3000 で起動。バックエンド API は既定で `http://localhost:8000/api`。

## 画面一覧

| パス | 内容 |
|---|---|
| `/` | ダッシュボード（Bot 状態・損益・緊急停止） |
| `/orders` | 注文管理 |
| `/positions` | 保有ポジション・資金 |
| `/watchlist` | 監視銘柄 |
| `/pnl` | 損益レポート |
| `/backtest` | バックテスト |
| `/audit` | 監査ログ |
| `/system-settings` | 証券会社・市場・通貨・取引モード |

## ドキュメント

- `.docs/architecture.md` — フロント構成・データフロー
- `.docs/api-usage.md` — ページ別 API 利用マップ
- バックエンド `.docs/api-spec.md` — API 仕様の正

## 開発

```bash
npm run dev      # 開発サーバー
npm run build    # 本番ビルド
npm run lint     # ESLint
```

Docker: バックエンドの `docker compose` と併用可能（standalone 出力）。
