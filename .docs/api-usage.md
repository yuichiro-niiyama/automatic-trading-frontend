# バックエンド API 利用マップ

## ベース URL

`http://localhost:8000/api`（`NEXT_PUBLIC_API_URL` 環境変数で変更可）

## ページ別 API 使用一覧

### ダッシュボード (`/`)

| API | メソッド | 用途 |
|-----|----------|------|
| `/bot/status` | GET | Bot状態・モード・緊急停止 |
| `/trading/positions` | GET | 保有ポジション一覧 |
| `/bot/mode` | PATCH | モード切替（paper/live） |
| `/trading/emergency-stop` | POST | 緊急停止 有効/解除 |

### 注文管理 (`/orders`)

| API | メソッド | 用途 |
|-----|----------|------|
| `/trading/orders` | POST | 新規注文発行 |
| `/trading/orders` | GET | 注文一覧取得 |
| `/trading/orders/{broker_order_id}` | DELETE | 注文キャンセル |

### 保有ポジション (`/positions`)

| API | メソッド | 用途 |
|-----|----------|------|
| `/trading/positions` | GET | ポジション一覧＋資金 |
| `/trading/close-all-positions` | POST | 全ポジション決済 |

### 監視銘柄 (`/watchlist`)

| API | メソッド | 用途 |
|-----|----------|------|
| `/watchlist/` | GET | 一覧取得 |
| `/watchlist/` | POST | 銘柄追加 |
| `/watchlist/{id}` | DELETE | 削除 |

### バックテスト (`/backtest`)

| API | メソッド | 用途 |
|-----|----------|------|
| `/backtest/run` | POST | 単一パラメータ実行 |
| `/backtest/compare` | POST | 複数パラメータ比較 |

### 監査ログ (`/audit`)

| API | メソッド | 用途 |
|-----|----------|------|
| `/audit-logs` | GET | ログ一覧（イベント種別フィルタ可） |

## 運用・デバッグ用（フロント未使用）

| API | 用途 |
|-----|------|
| `/broker/status`, `/broker/connection` | OpenD 接続確認 |
| `/broker/account`, `/broker/capabilities` | 口座・権限チェック |
