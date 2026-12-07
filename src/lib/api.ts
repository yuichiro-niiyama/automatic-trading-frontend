const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

/** OpenD 未起動時はバックエンドがブロックするため、待ちすぎないよう短めに切る */
export const API_REQUEST_TIMEOUT_MS = 4_000;

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), API_REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(`${API_URL}${path}`, {
      ...options,
      cache: "no-store",
      headers: { "Content-Type": "application/json", ...options?.headers },
      signal: controller.signal,
    });
    if (!res.ok) {
      const err = await res.text();
      throw new Error(`${res.status}: ${err}`);
    }
    return res.json();
  } catch (e) {
    if (e instanceof Error && e.name === "AbortError") {
      throw new Error(`timeout (${API_REQUEST_TIMEOUT_MS}ms): ${path}`);
    }
    throw e;
  } finally {
    clearTimeout(timeoutId);
  }
}

export const api = {
  // Bot
  getBotStatus: () => request<import("./types").BotStatus>("/bot/status"),
  updateBotMode: (trading_mode: string, confirmed: boolean) =>
    request<{ previous_mode: string; current_mode: string; message: string; requires_confirmation: boolean }>("/bot/mode", {
      method: "PATCH",
      body: JSON.stringify({ trading_mode, confirmed }),
    }),
  startBot: () => request<{ ok: boolean; message: string }>("/bot/start", { method: "POST" }),
  stopBot: () => request<{ ok: boolean; message: string }>("/bot/stop", { method: "POST" }),
  updateBotSettings: (body: { max_daily_loss?: number; stop_loss_pct?: number; take_profit_pct?: number; stop_loss_pct_short?: number; take_profit_pct_short?: number; max_positions?: number; max_capital_per_symbol_pct?: number; enabled?: boolean; long_enabled?: boolean; short_enabled?: boolean; auto_start_enabled?: boolean; auto_start_time?: string | null; auto_end_time?: string | null; auto_close_before_end?: boolean; auto_close_minutes?: number; base_capital?: number; entry_cooldown_after_stop_loss_min?: number }) =>
    request<import("./types").BotSettings>("/bot/settings", { method: "PATCH", body: JSON.stringify(body) }),

  // System Settings
  getSystemSettings: () => request<import("./types").SystemSettings>("/system/settings"),
  updateSystemSettings: (body: {
    trading_mode?: string;
    security_firm?: string;
    market?: string;
    currency?: string;
    allowed_order_types?: string;
    confirmed?: boolean;
  }) =>
    request<import("./types").SystemSettings>("/system/settings", { method: "PATCH", body: JSON.stringify(body) }),

  // Trading (paper/live 共通)
  placeOrder: (body: import("./types").PlaceOrderBody) =>
    request<import("./types").PaperOrder>("/trading/orders", { method: "POST", body: JSON.stringify({ order_type: "MARKET", ...body }) }),
  getOrders: () => request<import("./types").PaperOrder[]>("/trading/orders"),
  cancelOrder: (id: string) => request("/trading/orders/" + id, { method: "DELETE" }),
  syncPositions: () =>
    request<{ status: string; message: string }>("/trading/sync-positions", { method: "POST" }),
  setPositionAutoTrade: (symbol: string, auto_trade_enabled: boolean) =>
    request<{ symbol: string; auto_trade_enabled: boolean; message: string }>(
      `/trading/positions/${encodeURIComponent(symbol)}/auto-trade`,
      { method: "PATCH", body: JSON.stringify({ auto_trade_enabled }) },
    ),

  // Positions
  getPositions: () => request<import("./types").PositionSummary>("/trading/positions"),
  closeAllPositions: (reason: string) => request<{ closed_count: number; failed_count: number; closed_symbols: string[]; failed_symbols: string[]; reason: string }>("/trading/close-all-positions?reason=" + encodeURIComponent(reason), { method: "POST" }),
  emergencyStop: (activate: boolean, reason?: string) =>
    request<{ activated?: boolean; message: string; closed_positions?: string[] }>(`/trading/emergency-stop?activate=${activate}&reason=${encodeURIComponent(reason || "manual")}`, { method: "POST" }),

  // Watchlist
  getWatchlist: () => request<import("./types").WatchlistItem[]>("/watchlist/"),
  addWatchlist: (symbol: string, name: string) =>
    request("/watchlist/", { method: "POST", body: JSON.stringify({ symbol, name }) }),
  deleteWatchlist: (id: string) => request("/watchlist/" + id, { method: "DELETE" }),

  // P&L
  getTodayPnl: (date?: string) => request<import("./types").DailyPnl>(`/pnl/today${date ? `?date=${date}` : ""}`),
  getPnlSummary: (period?: string) => request<import("./types").PnlSummary>(`/pnl/summary?period=${period || "all"}`),
  getPnlBySymbol: () => request<import("./types").SymbolPerformance[]>("/pnl/by-symbol"),

  // Backtest
  runBacktest: (body: { symbol: string; short_window?: number; long_window?: number; initial_capital?: number; ktype?: string }) =>
    request<import("./types").BacktestResult>("/backtest/run", { method: "POST", body: JSON.stringify(body) }),
  compareBacktest: (body: { symbol: string; short_windows?: number[]; long_windows?: number[]; ktype?: string }) =>
    request<{ results: import("./types").BacktestResult[] }>("/backtest/compare", { method: "POST", body: JSON.stringify(body) }),

  // Audit
  getAuditLogs: (event_type?: string, limit?: number) =>
    request<import("./types").AuditLog[]>(`/audit-logs?limit=${limit || 100}${event_type ? "&event_type=" + event_type : ""}`),

  // Analytics（Bot 運用で自動収集）
  getTuningSummary: (period: import("./types").AnalyticsPeriod = "today") =>
    request<import("./types").TuningSummary>(`/analytics/tuning-summary?period=${period}`),
  getAnalyticsEvents: (params?: { event_type?: string; symbol?: string; strategy_name?: string; period?: import("./types").AnalyticsPeriod; days?: number; limit?: number }) => {
    const q = new URLSearchParams();
    q.set("limit", String(params?.limit ?? 100));
    if (params?.period) q.set("period", params.period);
    else q.set("days", String(params?.days ?? 7));
    if (params?.event_type) q.set("event_type", params.event_type);
    if (params?.symbol) q.set("symbol", params.symbol);
    if (params?.strategy_name) q.set("strategy_name", params.strategy_name);
    return request<import("./types").TradeAnalyticsEvent[]>(`/analytics/events?${q}`);
  },

  // Strategies
  getStrategies: () => request<import("./types").StrategyConfig[]>("/strategies/"),
  createStrategy: (body: { name: string; strategy_type: string; parameters: Record<string, unknown> }) =>
    request<import("./types").StrategyConfig>("/strategies/", { method: "POST", body: JSON.stringify(body) }),
  updateStrategy: (id: string, body: { name?: string; parameters?: Record<string, unknown> }) =>
    request<import("./types").StrategyConfig>("/strategies/" + id, { method: "PATCH", body: JSON.stringify(body) }),
  deleteStrategy: (id: string) => request("/strategies/" + id, { method: "DELETE" }),

  // Market
  getSnapshot: (symbols: string) => request<{ rows: Record<string, unknown>[] }>(`/market/snapshots?symbols=${symbols}`),

  // Strategy Sets
  getStrategySets: () => request<import("./types").StrategySetResponse[]>("/strategy-sets/"),
  getStrategySet: (id: string) => request<import("./types").StrategySetDetailResponse>(`/strategy-sets/${id}`),
  createStrategySet: (body: { name: string; description?: string; enabled?: boolean }) =>
    request<import("./types").StrategySetResponse>("/strategy-sets/", { method: "POST", body: JSON.stringify(body) }),
  updateStrategySet: (id: string, body: { name?: string; description?: string; enabled?: boolean }) =>
    request<import("./types").StrategySetResponse>(`/strategy-sets/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  deleteStrategySet: (id: string) => request(`/strategy-sets/${id}`, { method: "DELETE" }),
  activateStrategySet: (id: string) =>
    request<import("./types").StrategySetResponse>(`/strategy-sets/${id}/activate`, { method: "POST" }),
  addStrategyToSet: (setId: string, strategyConfigId: string) =>
    request<import("./types").StrategySetStrategyResponse>(`/strategy-sets/${setId}/strategies`, { method: "POST", body: JSON.stringify({ strategy_config_id: strategyConfigId }) }),
  updateSetStrategy: (setId: string, itemId: string, body: { enabled?: boolean }) =>
    request<import("./types").StrategySetStrategyResponse>(`/strategy-sets/${setId}/strategies/${itemId}`, { method: "PATCH", body: JSON.stringify(body) }),
  removeStrategyFromSet: (setId: string, itemId: string) => request(`/strategy-sets/${setId}/strategies/${itemId}`, { method: "DELETE" }),
  addSymbolToSet: (setId: string, watchlistItemId: string) =>
    request<import("./types").StrategySetSymbolResponse>(`/strategy-sets/${setId}/symbols`, { method: "POST", body: JSON.stringify({ watchlist_item_id: watchlistItemId }) }),
  removeSymbolFromSet: (setId: string, itemId: string) => request(`/strategy-sets/${setId}/symbols/${itemId}`, { method: "DELETE" }),
};
