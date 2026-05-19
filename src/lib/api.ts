const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    cache: "no-store",
    headers: { "Content-Type": "application/json", ...options?.headers },
    ...options,
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`${res.status}: ${err}`);
  }
  return res.json();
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
  updateBotSettings: (body: { max_daily_loss?: number; stop_loss_pct?: number; take_profit_pct?: number; stop_loss_pct_short?: number; take_profit_pct_short?: number; max_positions?: number; max_capital_per_symbol_pct?: number; enabled?: boolean; long_enabled?: boolean; short_enabled?: boolean; auto_start_enabled?: boolean; auto_start_time?: string | null; auto_end_time?: string | null; auto_close_before_end?: boolean; auto_close_minutes?: number; base_capital?: number }) =>
    request<import("./types").BotSettings>("/bot/settings", { method: "PATCH", body: JSON.stringify(body) }),

  // System Settings
  getSystemSettings: () => request<import("./types").SystemSettings>("/system/settings"),
  updateSystemSettings: (body: { trading_mode?: string; security_firm?: string; market?: string; currency?: string; allowed_order_types?: string }) =>
    request<import("./types").SystemSettings>("/system/settings", { method: "PATCH", body: JSON.stringify(body) }),

  // Orders
  placeOrder: (body: { symbol: string; side: string; order_type?: string; qty: number; limit_price?: number; confirmed?: boolean; strategy_name?: string; idempotency_key?: string }) =>
    request<import("./types").PaperOrder>("/paper/orders", { method: "POST", body: JSON.stringify({ order_type: "MARKET", ...body }) }),
  getOrders: () => request<import("./types").PaperOrder[]>("/paper/orders"),
  evaluatePendingOrders: () => request<import("./types").PaperOrder[]>("/paper/orders/evaluate", { method: "POST" }),
  cancelOrder: (id: string) => request("/paper/orders/" + id, { method: "DELETE" }),

  // Positions
  getPositions: () => request<import("./types").PositionSummary>("/paper/positions"),
  closeAllPositions: (reason: string) => request<{ closed_count: number; failed_count: number; closed_symbols: string[]; failed_symbols: string[]; reason: string }>("/paper/close-all-positions?reason=" + encodeURIComponent(reason), { method: "POST" }),
  emergencyStop: (activate: boolean, reason?: string) =>
    request<{ activated?: boolean; message: string; closed_positions?: string[] }>(`/paper/emergency-stop?activate=${activate}&reason=${encodeURIComponent(reason || "manual")}`, { method: "POST" }),

  // Watchlist
  getWatchlist: () => request<import("./types").WatchlistItem[]>("/watchlist/"),
  addWatchlist: (symbol: string, name: string) =>
    request("/watchlist/", { method: "POST", body: JSON.stringify({ symbol, name }) }),
  deleteWatchlist: (id: string) => request("/watchlist/" + id, { method: "DELETE" }),

  // P&L
  getTodayPnl: (date?: string) => request<import("./types").DailyPnl>(`/pnl/today${date ? `?date=${date}` : ""}`),
  getPnlHistory: (days?: number) => request<import("./types").DailyPnl[]>(`/pnl/history?days=${days || 30}`),
  getPnlSummary: (period?: string) => request<import("./types").PnlSummary>(`/pnl/summary?period=${period || "all"}`),
  getPnlBySymbol: () => request<import("./types").SymbolPerformance[]>("/pnl/by-symbol"),
  rebuildPnlHistory: (days: number = 30) =>
    request<{ updated_days: number; from_date: string | null; to_date: string | null; message: string }>(
      `/pnl/rebuild-history?days=${days}`,
      { method: "POST" }
    ),

  // Backtest
  runBacktest: (body: { symbol: string; short_window?: number; long_window?: number; initial_capital?: number; ktype?: string }) =>
    request<import("./types").BacktestResult>("/backtest/run", { method: "POST", body: JSON.stringify(body) }),
  compareBacktest: (body: { symbol: string; short_windows?: number[]; long_windows?: number[]; ktype?: string }) =>
    request<{ results: import("./types").BacktestResult[] }>("/backtest/compare", { method: "POST", body: JSON.stringify(body) }),

  // Audit
  getAuditLogs: (event_type?: string, limit?: number) =>
    request<import("./types").AuditLog[]>(`/audit-logs?limit=${limit || 100}${event_type ? "&event_type=" + event_type : ""}`),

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
