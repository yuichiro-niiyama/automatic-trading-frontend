# バックエンド API 利用マップ

## ベース URL

`http://localhost:8000/api`（`NEXT_PUBLIC_API_URL` 環境変数で変更可）

**注意**: 旧 `/api/paper/*` は `/api/trading/*` に統合済み。broker API から positions/orders を取得しない。

## ページ別 API 使用一覧

### ダッシュボード (`/`)

| API | メソッド | 用途 |
|-----|----------|------|
| `/bot/status` | GET | Bot状態・モード・緊急停止 |
| `/trading/positions` | GET | 保有ポジション一覧 |
| `/pnl/today` | GET | 本日損益 |
| `/bot/mode` | PATCH | モード切替（paper/live） |
| `/trading/emergency-stop` | POST | 緊急停止 有効/解除 |

### 注文管理 (`/orders`)

| API | メソッド | 用途 |
|-----|----------|------|
| `/trading/orders` | POST | 新規注文発行（`position_intent` 任意） |
| `/trading/orders` | GET | 注文一覧取得 |
| `/trading/orders/{broker_order_id}` | DELETE | 注文キャンセル |

### 保有ポジション (`/positions`)

| API | メソッド | 用途 |
|-----|----------|------|
| `/trading/positions` | GET | ポジション一覧＋資金 |
| `/trading/sync-positions` | POST | auto_trade フラグ行の確保 |
| `/trading/positions/{symbol}/auto-trade` | PATCH | 銘柄別自動売買 ON/OFF |
| `/trading/close-all-positions` | POST | 全ポジション決済 |

### 監視銘柄 (`/watchlist`)

| API | メソッド | 用途 |
|-----|----------|------|
| `/watchlist/` | GET | 一覧取得 |
| `/watchlist/` | POST | 銘柄追加 |
| `/watchlist/{id}` | DELETE | 削除 |

### 損益レポート (`/pnl`)

| API | メソッド | 用途 |
|-----|----------|------|
| `/pnl/today` | GET | 本日損益 |
| `/pnl/summary` | GET | 期間別サマリ |
| `/pnl/by-symbol` | GET | 銘柄別 |

### システム設定 (`/system-settings`)

| API | メソッド | 用途 |
|-----|----------|------|
| `/system/settings` | GET | 証券会社・市場・通貨・モード取得 |
| `/system/settings` | PATCH | システム設定更新（live 切替時 `confirmed` 必須） |

### バックテスト (`/backtest`)

| API | メソッド | 用途 |
|-----|----------|------|
| `/backtest/run` | POST | 単一パラメータ実行 |
| `/backtest/compare` | POST | 複数パラメータ比較 |

### チューニング分析 (`/analytics`)

| API | メソッド | 用途 |
|-----|----------|------|
| `/analytics/tuning-summary` | GET | 銘柄・戦略別の損切/利確集計と調整提案（`period`: `today` / `7d` / `30d`、または `days`） |
| `/analytics/events` | GET | 自動収集イベント一覧（`details.position_intent` / `closed_lots` 含む。フィルタ・`days`・`limit`） |

データは Bot 運用中にバックエンドが自動記録。手動取り込み不要。ロット突合の修復はフロントからは行わず、`task analytics:repair-lots`（CLI）を使用する。

### 監査ログ (`/audit`)

| API | メソッド | 用途 |
|-----|----------|------|
| `/audit-logs` | GET | ログ一覧（イベント種別フィルタ可） |

## 運用・デバッグ用（フロント未使用）

| API | 用途 |
|-----|------|
| `/broker/status`, `/broker/connection` | OpenD 接続確認 |
| `/broker/account`, `/broker/capabilities` | 口座・権限チェック |
| `/trading/check-risk` | 損切・利確の手動実行 |

## 削除済み（参照しない）

| 旧 API | 代替 |
|--------|------|
| `/api/paper/*` | `/api/trading/*` |
| `/api/broker/positions`, `/orders`, `/executions` | `/api/trading/*` |
| `/api/signals/evaluate` | Bot ループ内で評価 |
