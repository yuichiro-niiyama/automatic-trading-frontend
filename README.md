# automatic-trading-frontend

[automatic-trading](https://github.com/yuichiro-niiyama/automatic-trading) バックエンド向けの管理 UI（Next.js App Router）。

## 起動方法

### Docker（推奨）

前提: Docker / Docker Compose、[Task](https://taskfile.dev/installation/)（任意。macOS: `brew install go-task`）  
初回の `task init` ではローカル開発用に **npm install** も実行するため、**Node.js 20 以上 / npm** も必要です（Docker 実行時だけならホストに Node は不要）。

```bash
task init   # 初回のみ: npm install + イメージビルド
task up     # 起動
task down   # 停止
```

`task init` で用意されるもの（ホスト側）:

| パス | 作成される？ | 備考 |
|---|---|---|
| `node_modules/` | はい | `npm install` |
| `.env.local` | 無いときのみ | `.env.example` からコピー |
| `.next/`（ホスト） | いいえ | 初回の `npm run dev` / `npm run build` で生成（Next.js の通常動作） |
| Docker イメージ内のビルド成果物 | はい | `docker compose build` 内で `next build` 済み → `task up` でそのまま起動可能 |

再現確認や掃除するときは `task clean` → `task init` の順でクリーンな状態からやり直せます。

Task を使わない場合は次のコマンドで同じことができます。

| Task | 通常コマンド |
|---|---|
| `task init` | `npm install && docker compose build` |
| `task clean` | `docker compose down --rmi local --remove-orphans && rm -rf node_modules .next` |
| `task up` | `docker compose up -d` |
| `task down` | `docker compose down` |
| `task build` | `docker compose build --pull=false` |
| `task restart` | `docker compose down && docker compose build --pull=false && docker compose up -d` |

ホストに Node を入れず Docker だけ使う場合は、`task init` の代わりに `docker compose build` のみ実行してください。

http://localhost:3000 で起動。バックエンド API は既定で `http://localhost:8000/api`。
接続先を変える場合は `NEXT_PUBLIC_API_URL=http://example:8000/api docker compose up -d --build` のようにビルド時に指定してください。

### ローカル（開発用）

前提: Node.js 20 以上 / npm（`task init` 済みなら `npm install` は不要）

```bash
npm run dev
```

環境変数は [.env.example](.env.example) を `.env.local` にコピーして使います（`task init` で未作成時のみ自動コピー）。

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

## ライセンス

[MIT](LICENSE)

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
