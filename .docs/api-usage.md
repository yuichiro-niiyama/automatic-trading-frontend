# バックエンド API 利用マップ

## ベース URL

`http://localhost:8000/api`（`NEXT_PUBLIC_API_URL` 環境変数で変更可）

## ページ別 API 使用一覧

### ダッシュボード (`/`)

| API | メソッド | 用途 |
|-----|----------|------|
| `/bot/status` | GET | Bot状態・モード・緊急停止 |
| `/pnl/today` | GET | 本日の実現・含み損益 |
| `/paper/positions` | GET | 保有ポジション一覧 |
| `/bot/mode` | PATCH | モード切替（paper/live） |
| `/paper/emergency-stop` | POST | 緊急停止 有効/解除 |

### 注文管理 (`/orders`)

| API | メソッド | 用途 |
|-----|----------|------|
| `/paper/orders` | POST | 新規注文発行 |
| `/paper/orders` | GET | 注文一覧取得 |
| `/paper/orders/{id}` | DELETE | 注文キャンセル |
| `/paper/orders/evaluate` | POST | 未決済注文のmoomoo同期 |

### 保有ポジション (`/positions`)

| API | メソッド | 用途 |
|-----|----------|------|
| `/paper/positions` | GET | ポジション一覧＋資金 |
| `/paper/close-all-positions` | POST | 全ポジション決済 |

### 監視銘柄 (`/watchlist`)

| API | メソッド | 用途 |
|-----|----------|------|
| `/watchlist/` | GET | 一覧取得 |
| `/watchlist/` | POST | 銘柄追加 |
| `/watchlist/{id}` | PATCH | 有効/無効切替 |
| `/watchlist/{id}` | DELETE | 削除 |

### 損益レポート (`/pnl`)

| API | メソッド | 用途 |
|-----|----------|------|
| `/pnl/summary` | GET | 期間別サマリ（銘柄別・戦略別） |
| `/pnl/history` | GET | 日次損益履歴 |
| `/pnl/by-symbol` | GET | 銘柄別パフォーマンス |

### バックテスト (`/backtest`)

| API | メソッド | 用途 |
|-----|----------|------|
| `/backtest/run` | POST | 単一パラメータ実行 |
| `/backtest/compare` | POST | 複数パラメータ比較 |

### 監査ログ (`/audit`)

| API | メソッド | 用途 |
|-----|----------|------|
| `/audit-logs` | GET | ログ一覧（イベント種別フィルタ可） |
