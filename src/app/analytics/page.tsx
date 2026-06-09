"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import type {
  AnalyticsPeriod,
  LedgerRow,
  SessionCloseRow,
  StrategyTuningScore,
  SymbolTuningScore,
  TradeAnalyticsEvent,
  TuningRecommendation,
  TuningSummary,
} from "@/lib/types";

const PERIOD_OPTIONS: { key: AnalyticsPeriod; label: string }[] = [
  { key: "today", label: "今日" },
  { key: "7d", label: "7日" },
  { key: "30d", label: "30日" },
];

const RECOMMENDATION_LABELS: Record<TuningRecommendation, { label: string; desc: string; className: string }> = {
  keep_watch: { label: "様子見", desc: "データが少ないため判断保留", className: "bg-gray-700 text-gray-300" },
  keep_priority: { label: "優先維持", desc: "利確率が高い", className: "bg-green-900 text-green-200" },
  consider_remove: { label: "外す候補", desc: "損切が多い", className: "bg-red-900 text-red-200" },
  keep: { label: "現状維持", desc: "大きな変更は不要", className: "bg-blue-900 text-blue-200" },
  tighten_filters: { label: "フィルタ強化", desc: "シグナルを厳しくする検討", className: "bg-orange-900 text-orange-200" },
};

const EVENT_LABELS: Record<string, string> = {
  SIGNAL_BUY: "シグナル買い",
  SIGNAL_SELL: "シグナル売り",
  SIGNAL_FILTERED: "フィルタ不通過",
  ORDER_CREATED: "注文",
  ORDER_FILLED: "約定",
  ORDER_REJECTED: "拒否",
  STOP_LOSS_TRIGGERED: "損切",
  TAKE_PROFIT_TRIGGERED: "利確",
  SESSION_CLOSE_TRIGGERED: "終場決済",
};

export default function AnalyticsPage() {
  const [period, setPeriod] = useState<AnalyticsPeriod>("today");
  const [summary, setSummary] = useState<TuningSummary | null>(null);
  const [events, setEvents] = useState<TradeAnalyticsEvent[]>([]);
  const [tab, setTab] = useState<"ledger" | "symbol" | "strategy" | "events">("ledger");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(() => {
    setLoading(true);
    setError(null);
    Promise.all([
      api.getTuningSummary(period),
      api.getAnalyticsEvents({ period, limit: 150 }),
    ])
      .then(([s, ev]) => {
        setSummary(s);
        setEvents(ev);
      })
      .catch((e) => setError(String(e)))
      .finally(() => setLoading(false));
  }, [period]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const t = summary?.totals;

  return (
    <div className="max-w-6xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold">取引分析</h2>
        <p className="text-gray-500 text-sm mt-1">
          エントリー（新規建玉）と決済（損切・利確・終場）を分けて表示します。
        </p>
      </div>

      <section className="flex flex-wrap items-center gap-3">
        <span className="text-sm text-gray-400">期間</span>
        {PERIOD_OPTIONS.map((p) => (
          <button
            key={p.key}
            type="button"
            onClick={() => setPeriod(p.key)}
            className={`px-3 py-1.5 rounded text-sm font-bold ${
              period === p.key ? "bg-blue-700 text-white" : "bg-gray-800 text-gray-400 hover:bg-gray-700"
            }`}
          >
            {p.label}
          </button>
        ))}
        <button type="button" onClick={refresh} className="ml-auto px-4 py-1.5 rounded bg-gray-800 hover:bg-gray-700 text-sm">
          更新
        </button>
      </section>

      {loading && <div className="text-gray-400">読み込み中...</div>}
      {error && (
        <div className="bg-red-900/40 border border-red-800 rounded-lg p-4 text-red-200 text-sm">
          取得エラー: {error}
        </div>
      )}

      {summary && t && !loading && (
        <>
          <section className="bg-gray-900 rounded-lg p-5 space-y-3">
            <div className="text-sm text-gray-400">{summary.period_label}</div>
            <div className="text-lg font-bold leading-relaxed">
              エントリー <span className="text-blue-300">{t.entries}</span> 件
              （約定 {t.entries_filled}）
              <span className="text-gray-500 mx-2">／</span>
              決済 <span className="text-amber-200">{t.total_exits}</span> 件
              <span className="text-gray-400 text-base font-normal ml-2">
                （損切 {t.stop_loss}・利確 {t.take_profit}・終場 {t.session_close}）
              </span>
            </div>
            {t.entries > t.total_exits && (
              <p className="text-sm text-gray-400">
                注文が決済より多いのは正常です。差分 {t.entries - t.total_exits} 件はエントリー（建玉）注文です。
              </p>
            )}
          </section>

          <div className="flex flex-wrap gap-2 border-b border-gray-800 pb-1">
            <TabButton active={tab === "ledger"} onClick={() => setTab("ledger")}>
              取引台帳（{summary.ledger.length}）
            </TabButton>
            <TabButton active={tab === "symbol"} onClick={() => setTab("symbol")}>
              銘柄別（{summary.by_symbol.length}）
            </TabButton>
            <TabButton active={tab === "strategy"} onClick={() => setTab("strategy")}>
              戦略別（{summary.by_strategy.length}）
            </TabButton>
            <TabButton active={tab === "events"} onClick={() => setTab("events")}>
              全イベント（{events.length}）
            </TabButton>
          </div>

          {tab === "ledger" && <LedgerTable rows={summary.ledger} />}
          {tab === "symbol" && (
            <>
              <SymbolTable rows={summary.by_symbol} />
              {summary.session_closes.length > 0 && (
                <SessionCloseTable rows={summary.session_closes} />
              )}
            </>
          )}
          {tab === "strategy" && <StrategyTable rows={summary.by_strategy} />}
          {tab === "events" && <EventsTable events={events} />}

          <ul className="text-xs text-gray-500 space-y-1 list-disc list-inside">
            {summary.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function TabButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-4 py-2 text-sm font-bold rounded-t ${active ? "bg-gray-800 text-white" : "text-gray-500 hover:text-gray-300"}`}
    >
      {children}
    </button>
  );
}

function LedgerTable({ rows }: { rows: LedgerRow[] }) {
  return (
    <section className="bg-gray-900 rounded-lg overflow-x-auto">
      <p className="p-3 text-xs text-gray-500 border-b border-gray-800">
        時系列の取引ログ。エントリーと決済が混ざって見える場合はここで確認してください。
      </p>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-gray-400 border-b border-gray-800 text-left">
            <th className="p-3">日時 (ET)</th>
            <th className="p-3">種別</th>
            <th className="p-3">銘柄</th>
            <th className="p-3">売買</th>
            <th className="p-3 text-right">株数</th>
            <th className="p-3">戦略</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={`${row.at}-${row.event_type}-${i}`} className="border-b border-gray-800 hover:bg-gray-800/50">
              <td className="p-3 text-xs text-gray-500 whitespace-nowrap">{formatEt(row.at)}</td>
              <td className="p-3 text-xs font-bold">{row.kind}</td>
              <td className="p-3 font-mono text-xs">{row.symbol ?? "—"}</td>
              <td className="p-3 text-xs">{row.side ?? "—"}</td>
              <td className="p-3 text-right text-xs">{row.qty ?? "—"}</td>
              <td className="p-3 text-xs text-gray-400 max-w-[14rem] truncate" title={row.strategy_name ?? ""}>
                {row.strategy_name ?? "—"}
              </td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={6} className="p-8 text-center text-gray-500">
                この期間に取引はありません
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </section>
  );
}

function SymbolTable({ rows }: { rows: SymbolTuningScore[] }) {
  return (
    <section className="bg-gray-900 rounded-lg overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-gray-400 border-b border-gray-800 text-left">
            <th className="p-3" title="銘柄コード">銘柄</th>
            <th className="p-3 text-right" title="新規建玉の注文数">エントリー</th>
            <th className="p-3 text-right" title="エントリー注文の約定数">約定</th>
            <th className="p-3 text-right" title="Bot損切">損切</th>
            <th className="p-3 text-right" title="Bot利確">利確</th>
            <th className="p-3 text-right" title="引け前の自動決済">終場</th>
            <th className="p-3 text-right" title="損切+利確+終場">決済計</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.symbol} className="border-b border-gray-800 hover:bg-gray-800/50">
              <td className="p-3 font-mono text-xs">{row.symbol}</td>
              <td className="p-3 text-right text-blue-300">{row.entries}</td>
              <td className="p-3 text-right">{row.entries_filled}</td>
              <td className="p-3 text-right text-red-300">{row.stop_loss}</td>
              <td className="p-3 text-right text-green-300">{row.take_profit}</td>
              <td className="p-3 text-right text-amber-300">{row.session_close}</td>
              <td className="p-3 text-right font-bold">{row.total_exits}</td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={7} className="p-8 text-center text-gray-500">取引した銘柄はありません</td>
            </tr>
          )}
        </tbody>
      </table>
    </section>
  );
}

function StrategyTable({ rows }: { rows: StrategyTuningScore[] }) {
  return (
    <section className="bg-gray-900 rounded-lg overflow-x-auto">
      <p className="p-3 text-xs text-gray-500 border-b border-gray-800">
        エントリー戦略のみ。終場決済は戦略の成績ではなく下の「終場決済」または銘柄別を参照。
      </p>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-gray-400 border-b border-gray-800 text-left">
            <th className="p-3">戦略</th>
            <th className="p-3 text-right">エントリー</th>
            <th className="p-3 text-right">約定</th>
            <th className="p-3 text-right">損切</th>
            <th className="p-3 text-right">利確</th>
            <th className="p-3 text-right">利確率</th>
            <th className="p-3">提案</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.strategy_name} className="border-b border-gray-800 hover:bg-gray-800/50">
              <td className="p-3 text-xs max-w-[16rem] truncate" title={row.strategy_name}>{row.strategy_name}</td>
              <td className="p-3 text-right text-blue-300">{row.entries}</td>
              <td className="p-3 text-right">{row.entries_filled}</td>
              <td className="p-3 text-right text-red-300">{row.stop_loss}</td>
              <td className="p-3 text-right text-green-300">{row.take_profit}</td>
              <td className="p-3 text-right">{row.tp_rate_pct != null ? `${row.tp_rate_pct}%` : "—"}</td>
              <td className="p-3"><RecommendationBadge rec={row.recommendation} /></td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={7} className="p-8 text-center text-gray-500">戦略エントリーはありません</td>
            </tr>
          )}
        </tbody>
      </table>
    </section>
  );
}

function SessionCloseTable({ rows }: { rows: SessionCloseRow[] }) {
  return (
    <section className="bg-gray-900 rounded-lg overflow-x-auto">
      <h3 className="p-3 text-sm font-bold text-amber-200 border-b border-gray-800">
        終場前自動決済（引け前クローズ）
      </h3>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-gray-400 border-b border-gray-800 text-left">
            <th className="p-3">日時 (ET)</th>
            <th className="p-3">銘柄</th>
            <th className="p-3">売買</th>
            <th className="p-3 text-right">株数</th>
            <th className="p-3">元のエントリー戦略</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={`${row.created_at}-${row.symbol}-${i}`} className="border-b border-gray-800">
              <td className="p-3 text-xs text-gray-500">{formatEt(row.created_at)}</td>
              <td className="p-3 font-mono text-xs">{row.symbol ?? "—"}</td>
              <td className="p-3 text-xs">{row.side ?? "—"}</td>
              <td className="p-3 text-right text-xs">{row.qty ?? "—"}</td>
              <td className="p-3 text-xs text-gray-400">{row.entry_strategy ?? "不明"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function RecommendationBadge({ rec }: { rec: TuningRecommendation }) {
  const meta = RECOMMENDATION_LABELS[rec] ?? RECOMMENDATION_LABELS.keep;
  return (
    <span className={`px-2 py-0.5 rounded text-xs font-bold ${meta.className}`} title={meta.desc}>
      {meta.label}
    </span>
  );
}

function EventsTable({ events }: { events: TradeAnalyticsEvent[] }) {
  return (
    <section className="bg-gray-900 rounded-lg overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-gray-400 border-b border-gray-800 text-left">
            <th className="p-3">日時</th>
            <th className="p-3">種別</th>
            <th className="p-3">銘柄</th>
            <th className="p-3">戦略</th>
            <th className="p-3">詳細</th>
          </tr>
        </thead>
        <tbody>
          {events.map((ev) => (
            <tr key={ev.id} className="border-b border-gray-800 hover:bg-gray-800/50">
              <td className="p-3 text-gray-500 text-xs whitespace-nowrap">{new Date(ev.created_at).toLocaleString("ja-JP")}</td>
              <td className="p-3 text-xs">{EVENT_LABELS[ev.event_type] ?? ev.event_type}</td>
              <td className="p-3 font-mono text-xs">{ev.symbol ?? "—"}</td>
              <td className="p-3 text-xs text-gray-400 max-w-[12rem] truncate">{ev.strategy_name ?? "—"}</td>
              <td className="p-3 text-xs text-gray-400">
                {ev.side && <span>{ev.side} </span>}
                {ev.qty != null && <span>{ev.qty}株 </span>}
                {ev.message && <span className="text-gray-500">{ev.message}</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function formatEt(iso: string): string {
  return new Date(iso).toLocaleString("ja-JP", { timeZone: "America/New_York" });
}
