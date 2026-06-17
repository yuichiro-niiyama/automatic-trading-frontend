/* API Response Types */

export interface BotStatus {
  trading_mode: string;
  security_firm: string;
  market: string;
  currency: string;
  emergency_stop_active: boolean;
  emergency_stop_reason: string | null;
  daily_realized_pl: string;
  max_daily_loss: string;
  stop_loss_pct: string;
  take_profit_pct: string;
  stop_loss_pct_short: string;
  take_profit_pct_short: string;
  bot_enabled: boolean;
  long_enabled: boolean;
  short_enabled: boolean;
  loop_running: boolean;
  max_positions: number;
  max_capital_per_symbol_pct: string;
  auto_start_enabled: boolean;
  auto_start_time: string | null;
  auto_end_time: string | null;
  auto_close_before_end: boolean;
  auto_close_minutes: number;
  base_capital: string;
  entry_cooldown_after_stop_loss_min: number;
}

export type PositionIntent = "open_long" | "open_short" | "close_long" | "cover_short";

export interface ClosedLotRow {
  entry_broker_order_id: string;
  qty: number;
}

export type OrderSizingMethod = "qty" | "notional_usd" | "symbol_budget";

export interface PaperOrder {
  broker_order_id: string | null;
  symbol: string;
  side: string;
  order_type: string;
  qty: number;
  limit_price: string | null;
  filled_qty: number;
  filled_price: string | null;
  status: string;
  message: string | null;
  confirmation_required: boolean;
  sizing_method?: OrderSizingMethod | null;
  order_notional_usd?: number | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface PlaceOrderBody {
  symbol: string;
  side: string;
  order_type?: string;
  qty?: number;
  order_notional_usd?: number;
  use_symbol_budget?: boolean;
  limit_price?: number;
  confirmed?: boolean;
  session?: string;
  /** 建玉意図。手動決済時は close_long / cover_short を明示すると分析ログが正確になる。 */
  position_intent?: PositionIntent;
}

export interface Position {
  id: string;
  symbol: string;
  qty: number;
  avg_cost_price: string;
  current_price: string | null;
  market_value: string | null;
  unrealized_pl: string | null;
  pl_ratio: string | null;
  today_pl_val: string | null;
  pending_qty: number;
  auto_trade_enabled: boolean;
  updated_at: string;
}

export interface PositionSummary {
  positions: Position[];
  total_market_value: string;
  available_cash: string;
  total_assets: string | null;
  account_market_val: string | null;
  account_unrealized_pl: string | null;
  message: string;
}

export interface WatchlistItem {
  id: string;
  symbol: string;
  name: string;
  market: string;
}

export interface DailyPnl {
  date: string;
  realized_pl: string;
  unrealized_pl: string;
  total_pl: string;
  total_trades: number;
  winning_trades: number;
  total_assets: string | null;
  account_growth: string | null;
  realized_pl_account: string | null;
  prev_day_assets: string | null;
  day_change: string | null;
}

export interface SymbolPerformance {
  symbol: string;
  total_trades: number;
  winning_trades: number;
  losing_trades: number;
  win_rate: string;
  total_realized_pl: string;
  avg_profit_per_trade: string;
}

export interface PnlSummary {
  period: string;
  realized_pl: string;
  unrealized_pl: string;
  total_pl: string;
  total_trades: number;
  total_assets: string | null;
  account_growth: string | null;
  realized_pl_account: string | null;
  total_wins: number;
  win_rate: string;
  by_symbol: SymbolPerformance[];
}

export interface BacktestResult {
  symbol: string;
  strategy_type: string;
  strategy_params: { short_window: number; long_window: number };
  start_date: string;
  end_date: string;
  initial_capital: number;
  final_capital: number;
  total_return_pct: number;
  total_trades: number;
  winning_trades: number;
  losing_trades: number;
  win_rate: number;
  profit_factor: number;
  max_drawdown_pct: number;
  avg_return_per_trade: number;
  equity_curve: { date: string; equity: number }[];
}

export interface AuditLog {
  id: string;
  event_type: string;
  entity_type: string | null;
  entity_id: string | null;
  details: Record<string, unknown> | null;
  created_at: string;
}

export type TuningRecommendation =
  | "keep_watch"
  | "keep_priority"
  | "consider_remove"
  | "keep"
  | "tighten_filters";

export interface SymbolTuningScore {
  symbol: string;
  stop_loss: number;
  take_profit: number;
  session_close: number;
  strategy_exit: number;
  total_exits: number;
  matched_round_trips: number;
  open_round_trips: number;
  tp_rate_pct: number | null;
  signals: number;
  entries: number;
  entries_filled: number;
  long_entries: number;
  short_entries: number;
  orders: number;
  orders_filled: number;
  recommendation: TuningRecommendation;
}

export interface StrategyTuningScore {
  strategy_name: string;
  stop_loss: number;
  take_profit: number;
  session_close: number;
  strategy_exit: number;
  total_exits: number;
  tp_rate_pct: number | null;
  signals: number;
  entries: number;
  entries_filled: number;
  long_entries: number;
  short_entries: number;
  orders: number;
  orders_filled: number;
  recommendation: TuningRecommendation;
}

export interface DirectionSummary {
  direction: string;
  label: string;
  entries: number;
  matched_round_trips: number;
  open_round_trips: number;
  stop_loss: number;
  take_profit: number;
  session_close: number;
  total_exits: number;
  risk_exits: number;
  win_rate_pct: number | null;
}

export interface UnmatchedEntryRow {
  direction: string;
  direction_label: string;
  symbol: string;
  entry_at: string;
  entry_broker_order_id?: string | null;
  strategy_name: string | null;
  qty: number | null;
  status: string;
  explanation: string;
}

export interface MatchedRoundTripRow {
  direction: string;
  direction_label: string;
  symbol: string;
  entry_at: string;
  exit_at: string;
  entry_strategy: string | null;
  exit_kind: string;
  exit_event_type: string;
  qty: number | null;
}

export interface TuningTotals {
  entries: number;
  entries_filled: number;
  long_entries: number;
  short_entries: number;
  stop_loss: number;
  take_profit: number;
  session_close: number;
  total_exits: number;
  risk_exits: number;
  win_rate_pct: number | null;
  matched_round_trips: number;
  /** 決済イベントが記録されていないエントリー（保有中とは限らない） */
  open_round_trips: number;
  orders: number;
  orders_filled: number;
}

export interface SessionCloseRow {
  symbol: string | null;
  side: string | null;
  qty: number | null;
  entry_strategy: string | null;
  created_at: string;
  message: string | null;
}

export interface LedgerRow {
  at: string;
  kind: string;
  event_type: string;
  symbol: string | null;
  side: string | null;
  position_side?: string | null;
  action?: string | null;
  qty: number | null;
  strategy_name: string | null;
  message: string | null;
}

export type AnalyticsPeriod = "today" | "7d" | "30d";

export interface TuningSummary {
  period: AnalyticsPeriod;
  period_label: string;
  days: number | null;
  since: string;
  total_events: number;
  totals: TuningTotals;
  by_direction: DirectionSummary[];
  ledger: LedgerRow[];
  matched_round_trips: MatchedRoundTripRow[];
  unmatched_entries: UnmatchedEntryRow[];
  session_closes: SessionCloseRow[];
  by_symbol: SymbolTuningScore[];
  by_strategy: StrategyTuningScore[];
  notes: string[];
}

export interface TradeAnalyticsEvent {
  id: string;
  event_type: string;
  symbol: string | null;
  strategy_name: string | null;
  strategy_type: string | null;
  signal: string | null;
  side: string | null;
  qty: string | null;
  price: string | null;
  change_pct: string | null;
  score: string | null;
  trading_mode: string | null;
  broker_order_id: string | null;
  message: string | null;
  details: Record<string, unknown> | null;
  created_at: string;
}

export interface BotSettings {
  message: string;
  max_daily_loss: string;
  stop_loss_pct: string;
  take_profit_pct: string;
  stop_loss_pct_short: string;
  take_profit_pct_short: string;
  max_positions: number;
  max_capital_per_symbol_pct: string;
  enabled: boolean;
  long_enabled: boolean;
  short_enabled: boolean;
  auto_start_enabled: boolean;
  auto_start_time: string | null;
  auto_end_time: string | null;
  auto_close_before_end: boolean;
  auto_close_minutes: number;
  base_capital: string;
  entry_cooldown_after_stop_loss_min: number;
}

export interface SystemSettings {
  trading_mode: string;
  security_firm: string;
  market: string;
  currency: string;
  allowed_order_types: string;
  message?: string;
}

export interface StrategyConfig {
  id: string;
  name: string;
  strategy_type: string;
  parameters: Record<string, unknown>;
}

export interface StrategySetResponse {
  id: string;
  name: string;
  description: string | null;
  enabled: boolean;
  created_at: string;
  updated_at: string;
  strategy_count: number;
  symbol_count: number;
}

export interface StrategySetStrategyResponse {
  id: string;
  strategy_set_id: string;
  strategy_config_id: string;
  enabled: boolean;
  strategy_name: string;
  strategy_type: string;
}

export interface StrategySetSymbolResponse {
  id: string;
  strategy_set_id: string;
  watchlist_item_id: string;
  enabled: boolean;
  symbol: string;
  name: string;
  market: string;
}

export interface StrategySetDetailResponse extends StrategySetResponse {
  strategies: StrategySetStrategyResponse[];
  symbols: StrategySetSymbolResponse[];
}
