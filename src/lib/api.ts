const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";
const FALLBACK_API_URL = API_URL.includes("localhost")
  ? API_URL.replace("localhost", "127.0.0.1")
  : null;

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const req: RequestInit = {
    cache: "no-store",
    headers: { "Content-Type": "application/json", ...options?.headers },
    ...options,
  };
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, req);
  } catch (primaryError) {
    if (!FALLBACK_API_URL) {
      throw new Error(`API接続に失敗しました: ${String(primaryError)}`);
    }
    try {
      res = await fetch(`${FALLBACK_API_URL}${path}`, req);
    } catch (fallbackError) {
      throw new Error(
        `API接続に失敗しました。` +
        ` primary=${API_URL}${path}, fallback=${FALLBACK_API_URL}${path}, ` +
        `error=${String(fallbackError)}`,
      );
    }
  }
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
  updateBotSettings: (body: { max_daily_loss?: number; stop_loss_pct?: number; take_profit_pct?: number; stop_loss_pct_short?: number; take_profit_pct_short?: number; max_positions?: number; max_capital_per_symbol_pct?: number; enabled?: boolean; long_enabled?: boolean; short_enabled?: boolean; auto_start_enabled?: boolean; auto_start_time?: string | null; auto_end_time?: string | null; auto_close_before_end?: boolean; auto_close_minutes?: number }) =>
    request<import("./types").BotSettings>("/bot/settings", { method: "PATCH", body: JSON.stringify(body) }),

  // Orders
  placeOrder: (body: { symbol: string; side: string; order_type?: string; qty: number; limit_price?: number; confirmed?: boolean; strategy_name?: string; idempotency_key?: string }) =>
    request<import("./types").PaperOrder>("/paper/orders", { method: "POST", body: JSON.stringify({ order_type: "MARKET", ...body }) }),
  getOrders: () => request<import("./types").PaperOrder[]>("/paper/orders"),
  evaluatePendingOrders: () => request<import("./types").PaperOrder[]>("/paper/orders/evaluate", { method: "POST" }),
  cancelOrder: (id: string) => request("/paper/orders/" + id, { method: "DELETE" }),

  // Positions
  getPositions: () => request<import("./types").PositionSummary>("/paper/positions"),
  setPositionAutoTrade: (symbol: string, auto_trade_enabled: boolean) =>
    request<{ symbol: string; auto_trade_enabled: boolean; message: string }>(
      `/paper/positions/${encodeURIComponent(symbol)}/auto-trade`,
      { method: "PATCH", body: JSON.stringify({ auto_trade_enabled }) },
    ),
  closeAllPositions: (reason: string) => request<{ closed_count: number; failed_count: number; closed_symbols: string[]; failed_symbols: string[]; reason: string }>("/paper/close-all-positions?reason=" + encodeURIComponent(reason), { method: "POST" }),
  emergencyStop: (activate: boolean, reason?: string) =>
    request<{ activated?: boolean; message: string; closed_positions?: string[] }>(`/paper/emergency-stop?activate=${activate}&reason=${encodeURIComponent(reason || "manual")}`, { method: "POST" }),

  // Watchlist
  getWatchlist: () => request<import("./types").WatchlistItem[]>("/watchlist/"),
  addWatchlist: (symbol: string, name: string) =>
    request("/watchlist/", { method: "POST", body: JSON.stringify({ symbol, name }) }),
  deleteWatchlist: (id: string) => request("/watchlist/" + id, { method: "DELETE" }),
  toggleWatchlist: (id: string, enabled: boolean) =>
    request("/watchlist/" + id, { method: "PATCH", body: JSON.stringify({ enabled }) }),

  // P&L
  getTodayPnl: (date?: string) => request<import("./types").DailyPnl>(`/pnl/today${date ? `?date=${date}` : ""}`),
  getPnlHistory: (days?: number) => request<import("./types").DailyPnl[]>(`/pnl/history?days=${days || 30}`),
  getPnlSummary: (period?: string) => request<import("./types").PnlSummary>(`/pnl/summary?period=${period || "all"}`),
  rebuildPnlHistory: (days?: number) => request<import("./types").PnlRebuildResult>(`/pnl/rebuild-history?days=${days || 30}`, { method: "POST" }),
  getPnlBySymbol: () => request<import("./types").SymbolPerformance[]>("/pnl/by-symbol"),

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
  createStrategy: (body: { name: string; strategy_type: string; parameters: Record<string, unknown>; enabled?: boolean }) =>
    request<import("./types").StrategyConfig>("/strategies/", { method: "POST", body: JSON.stringify(body) }),
  updateStrategy: (id: string, body: { name?: string; parameters?: Record<string, unknown>; enabled?: boolean }) =>
    request<import("./types").StrategyConfig>("/strategies/" + id, { method: "PATCH", body: JSON.stringify(body) }),
  deleteStrategy: (id: string) => request("/strategies/" + id, { method: "DELETE" }),

  // Market
  getSnapshot: (symbols: string) => request<{ rows: Record<string, unknown>[] }>(`/market/snapshots?symbols=${symbols}`),
};
