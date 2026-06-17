"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { summarizeEventDetails } from "@/lib/analyticsDetails";
import type {
  AnalyticsPeriod,
  DirectionSummary,
  LedgerRow,
  SessionCloseRow,
  StrategyTuningScore,
  SymbolTuningScore,
  TradeAnalyticsEvent,
  TuningRecommendation,
  TuningSummary,
  UnmatchedEntryRow,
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
  STRATEGY_EXIT_TRIGGERED: "戦略決済",
};

const DIRECTION_BADGE: Record<string, string> = {
  long: "bg-blue-900/80 text-blue-200",
  short: "bg-orange-900/80 text-orange-200",
  ロング: "bg-blue-900/80 text-blue-200",
  ショート: "bg-orange-900/80 text-orange-200",
};

const LEDGER_KIND_CLASS: Record<string, string> = {
  注文: "text-slate-400",
  約定: "text-cyan-400 font-semibold",
  損切: "text-red-300",
  利確: "text-green-300",
  終場: "text-amber-300",
  終場決済: "text-amber-300",
  戦略決: "text-purple-300",
  戦略売り: "text-purple-300",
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
  const unmatched = summary?.unmatched_entries ?? [];
  const winRate = t?.win_rate_pct;

  return (
    <div className="max-w-6xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold">取引分析</h2>
        <p className="text-gray-500 text-sm mt-1">
          <span className="text-blue-300">ロング</span> = BUYで建て → SELLで決済。
          <span className="text-orange-300 ml-2">ショート</span> = SELLで建て → BUYで買い戻し。
          下の台帳の「方向」「建/決」列で追えます。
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
          <section className="bg-gray-900 rounded-lg p-5 space-y-4">
            <div className="flex flex-wrap items-baseline gap-3">
              <div className="text-sm text-gray-400">{summary.period_label}</div>
              <div className="text-xs text-gray-500">
                建玉計 L{t.long_entries ?? 0} + S{t.short_entries ?? 0} = {t.entries} 回
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {(summary.by_direction ?? []).map((block) => (
                <DirectionPanel key={block.direction} block={block} />
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-1 bg-gray-800/80 rounded-lg p-4 border border-gray-700">
                <div className="text-xs text-gray-400 mb-1">全体利確率（L+S・損切/利確のみ）</div>
                <div className={`text-4xl font-bold ${winRate != null && winRate >= 50 ? "text-green-300" : "text-red-300"}`}>
                  {winRate != null ? `${winRate}%` : "—"}
                </div>
                <div className="text-sm text-gray-400 mt-2">
                  利確 <span className="text-green-300 font-bold">{t.take_profit}</span>
                  {" / "}
                  損切 <span className="text-red-300 font-bold">{t.stop_loss}</span>
                  {t.risk_exits > 0 && (
                    <span className="text-gray-500"> （計 {t.risk_exits} 回）</span>
                  )}
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  終場決済 {t.session_close} 回は含みません。
                </p>
              </div>

              <StatCard
                label="建玉→決済が突合できた回数（L+S）"
                value={t.matched_round_trips ?? 0}
                sub={`建玉 ${t.entries} 回のうち`}
                tone="blue"
              />
              <StatCard
                label="決済ログ未紐付けの建玉"
                value={t.open_round_trips}
                sub={
                  t.open_round_trips > 0
                    ? "建玉だけ記録され決済イベントが無い（下表）"
                    : "すべての建玉に決済イベントあり"
                }
                tone={t.open_round_trips > 0 ? "yellow" : "gray"}
              />
            </div>

            {unmatched.length > 0 && (
              <UnmatchedEntriesTable rows={unmatched} />
            )}

            <details className="text-sm text-gray-400">
              <summary className="cursor-pointer hover:text-gray-300">用語（トレーダー向け）</summary>
              <ul className="mt-2 space-y-1 list-disc list-inside text-xs text-gray-500">
                <li><strong className="text-blue-300">ロング建</strong> = BUY約定。決済は SELL（損切/利確/終場/戦略決済）</li>
                <li><strong className="text-orange-300">ショート建</strong> = SELL約定。決済は BUY買い戻し</li>
                <li><strong className="text-red-300">損切</strong> — 含み損が Bot 設定%を超えた瞬間</li>
                <li><strong className="text-green-300">利確</strong> — 含み益が Bot 設定%を超えた瞬間</li>
                <li><strong className="text-amber-300">終場決済</strong> — セッション終了 N 分前の強制クローズ</li>
                <li><strong className="text-purple-300">戦略決済</strong> — 逆シグナル等でポジションを閉じたとき</li>
              </ul>
            </details>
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

function DirectionPanel({ block }: { block: DirectionSummary }) {
  const isLong = block.direction === "long";
  const border = isLong ? "border-blue-800/60" : "border-orange-800/60";
  const title = isLong ? "text-blue-200" : "text-orange-200";
  const entryHint = isLong ? "BUY建" : "SELL建";
  const exitHint = isLong ? "SELL決" : "BUY戻";

  return (
    <div className={`bg-gray-800/60 rounded-lg p-4 border ${border}`}>
      <div className="flex items-center gap-2 mb-3">
        <DirectionBadge label={block.label} direction={block.direction} />
        <span className="text-xs text-gray-500">{entryHint} → {exitHint}</span>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
        <MiniStat label="建玉" value={block.entries} />
        <MiniStat label="突合" value={block.matched_round_trips} sub={`未紐付 ${block.open_round_trips}`} />
        <MiniStat label="損切" value={block.stop_loss} tone="red" />
        <MiniStat label="利確" value={block.take_profit} tone="green" />
      </div>
      <div className={`mt-3 text-sm ${title}`}>
        利確率{" "}
        <span className="font-bold text-lg">
          {block.win_rate_pct != null ? `${block.win_rate_pct}%` : "—"}
        </span>
        <span className="text-xs text-gray-500 ml-2">終場 {block.session_close}</span>
      </div>
    </div>
  );
}

function DirectionBadge({ label, direction }: { label: string; direction: string }) {
  return (
    <span className={`px-2 py-0.5 rounded text-xs font-bold ${DIRECTION_BADGE[direction] ?? "bg-gray-700"}`}>
      {label}
    </span>
  );
}

function MiniStat({
  label,
  value,
  sub,
  tone,
}: {
  label: string;
  value: number;
  sub?: string;
  tone?: "red" | "green";
}) {
  const valueClass =
    tone === "red" ? "text-red-300" : tone === "green" ? "text-green-300" : "text-gray-100";
  return (
    <div>
      <div className="text-[10px] text-gray-500 uppercase">{label}</div>
      <div className={`text-xl font-bold ${valueClass}`}>{value}</div>
      {sub && <div className="text-[10px] text-gray-500">{sub}</div>}
    </div>
  );
}

function UnmatchedEntriesTable({ rows }: { rows: UnmatchedEntryRow[] }) {
  return (
    <section className="bg-yellow-900/20 border border-yellow-800/60 rounded-lg overflow-x-auto">
      <h3 className="p-3 text-sm font-bold text-yellow-200 border-b border-yellow-800/50">
        決済ログ未紐付けの建玉（{rows.length}件）
      </h3>
      <p className="px-3 pt-2 text-xs text-yellow-100/80">
        建玉約定はあるが、対応する決済イベント（損切・利確・終場・戦略決済）と突合できません。
      </p>
      <table className="w-full text-sm mt-2">
        <thead>
          <tr className="text-gray-400 border-b border-yellow-800/40 text-left">
            <th className="p-3">方向</th>
            <th className="p-3">建玉日時 (ET)</th>
            <th className="p-3">エントリー注文ID</th>
            <th className="p-3">銘柄</th>
            <th className="p-3 text-right">株数</th>
            <th className="p-3">戦略</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={`${row.direction}-${row.symbol}-${row.entry_at}-${row.entry_broker_order_id ?? ""}`} className="border-b border-yellow-800/30">
              <td className="p-3">
                <DirectionBadge label={row.direction_label ?? (row.direction === "short" ? "ショート" : "ロング")} direction={row.direction} />
              </td>
              <td className="p-3 text-xs text-gray-400 whitespace-nowrap">{formatEt(row.entry_at)}</td>
              <td className="p-3 font-mono text-xs text-gray-300" title={row.entry_broker_order_id ?? undefined}>
                {row.entry_broker_order_id ? row.entry_broker_order_id.slice(-12) : "—"}
              </td>
              <td className="p-3 font-mono text-xs">{row.symbol}</td>
              <td className="p-3 text-right text-xs">{row.qty ?? "—"}</td>
              <td className="p-3 text-xs">{row.strategy_name ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function StatCard({
  label,
  value,
  sub,
  tone,
}: {
  label: string;
  value: number;
  sub: string;
  tone: "blue" | "amber" | "green" | "yellow" | "gray";
}) {
  const valueClass = {
    blue: "text-blue-300",
    amber: "text-amber-200",
    green: "text-green-300",
    yellow: "text-yellow-200",
    gray: "text-gray-300",
  }[tone];

  return (
    <div className="bg-gray-800/60 rounded-lg p-3 border border-gray-700/50">
      <div className="text-xs text-gray-400 mb-1">{label}</div>
      <div className={`text-2xl font-bold ${valueClass}`}>{value}</div>
      <div className="text-xs text-gray-500 mt-1">{sub}</div>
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
        新しい順（上ほど直近）。約定は注文の直後（ミリ秒表示）。灰色=注文、水色=約定。
      </p>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-gray-400 border-b border-gray-800 text-left">
            <th className="p-3">日時 (ET)</th>
            <th className="p-3">方向</th>
            <th className="p-3">建/決</th>
            <th className="p-3">種別</th>
            <th className="p-3">銘柄</th>
            <th className="p-3">売買</th>
            <th className="p-3 text-right">株数</th>
            <th className="p-3">戦略</th>
            <th className="p-3">メモ</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={`${row.at}-${row.event_type}-${i}`} className="border-b border-gray-800 hover:bg-gray-800/50">
              <td className="p-3 text-xs text-gray-500 whitespace-nowrap">{formatEtMs(row.at)}</td>
              <td className="p-3 text-xs">
                {row.position_side ? (
                  <DirectionBadge label={row.position_side} direction={row.position_side === "ショート" ? "short" : "long"} />
                ) : (
                  "—"
                )}
              </td>
              <td className="p-3 text-xs text-gray-300">{row.action ?? "—"}</td>
              <td className={`p-3 text-xs font-bold ${LEDGER_KIND_CLASS[row.kind] ?? ""}`}>{row.kind}</td>
              <td className="p-3 font-mono text-xs">{row.symbol ?? "—"}</td>
              <td className="p-3 text-xs">{row.side ?? "—"}</td>
              <td className="p-3 text-right text-xs">{row.qty ?? "—"}</td>
              <td className="p-3 text-xs text-gray-400 max-w-[12rem] truncate" title={row.strategy_name ?? ""}>
                {row.strategy_name ?? "—"}
              </td>
              <td className="p-3 text-xs text-gray-500 max-w-[14rem] truncate" title={row.message ?? ""}>
                {row.message ?? "—"}
              </td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={9} className="p-8 text-center text-gray-500">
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
      <p className="p-3 text-xs text-gray-500 border-b border-gray-800">
        決済内訳は建玉→決済の突合結果。突合=建玉数・未紐付=0が正常（保有中を除く）。
      </p>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-gray-400 border-b border-gray-800 text-left">
            <th className="p-3">銘柄</th>
            <th className="p-3 text-right" title="BUY建玉">L建</th>
            <th className="p-3 text-right" title="SELL建玉（信用売り）">S建</th>
            <th className="p-3 text-right">損切</th>
            <th className="p-3 text-right">利確</th>
            <th className="p-3 text-right" title="引け前の自動決済">終場</th>
            <th className="p-3 text-right" title="戦略シグナル決済">戦略決</th>
            <th className="p-3 text-right" title="突合できた建玉→決済">突合</th>
            <th className="p-3 text-right" title="決済ログ未紐付け建玉">未紐付</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const open = row.open_round_trips ?? 0;
            const matched = row.matched_round_trips ?? 0;
            return (
              <tr key={row.symbol} className="border-b border-gray-800 hover:bg-gray-800/50">
                <td className="p-3 font-mono text-xs">{row.symbol}</td>
                <td className="p-3 text-right text-blue-300">{row.long_entries ?? 0}</td>
                <td className="p-3 text-right text-orange-300">{row.short_entries ?? 0}</td>
                <td className="p-3 text-right text-red-300">{row.stop_loss}</td>
                <td className="p-3 text-right text-green-300">{row.take_profit}</td>
                <td className="p-3 text-right text-amber-300">{row.session_close}</td>
                <td className="p-3 text-right text-purple-300">{row.strategy_exit ?? 0}</td>
                <td className="p-3 text-right font-bold text-gray-200">{matched}</td>
                <td className={`p-3 text-right ${open > 0 ? "text-yellow-300 font-bold" : "text-gray-500"}`}>
                  {open}
                </td>
              </tr>
            );
          })}
          {rows.length === 0 && (
            <tr>
              <td colSpan={9} className="p-8 text-center text-gray-500">取引した銘柄はありません</td>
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
        損切・利確は建玉時の戦略に帰属（突合ベース）。L建=BUY、S建=SELL。
      </p>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-gray-400 border-b border-gray-800 text-left">
            <th className="p-3">戦略</th>
            <th className="p-3 text-right">L建</th>
            <th className="p-3 text-right">S建</th>
            <th className="p-3 text-right">損切</th>
            <th className="p-3 text-right">利確</th>
            <th className="p-3 text-right" title="戦略シグナル決済">戦略決</th>
            <th className="p-3 text-right">利確率</th>
            <th className="p-3">提案</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.strategy_name} className="border-b border-gray-800 hover:bg-gray-800/50">
              <td className="p-3 text-xs max-w-[16rem] truncate" title={row.strategy_name}>{row.strategy_name}</td>
              <td className="p-3 text-right text-blue-300">{row.long_entries ?? 0}</td>
              <td className="p-3 text-right text-orange-300">{row.short_entries ?? 0}</td>
              <td className="p-3 text-right text-red-300">{row.stop_loss}</td>
              <td className="p-3 text-right text-green-300">{row.take_profit}</td>
              <td className="p-3 text-right text-purple-300">{row.strategy_exit ?? 0}</td>
              <td className="p-3 text-right">{row.tp_rate_pct != null ? `${row.tp_rate_pct}%` : "—"}</td>
              <td className="p-3"><RecommendationBadge rec={row.recommendation} /></td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={8} className="p-8 text-center text-gray-500">戦略エントリーはありません</td>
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
        終場前自動決済（Bot設定どおりの引け前クローズ）
      </h3>
      <p className="px-3 pt-2 text-xs text-gray-500">
        取引セッション終了の数分前に、残っているポジションをすべて閉じた記録です。
      </p>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-gray-400 border-b border-gray-800 text-left">
            <th className="p-3">日時 (ET)</th>
            <th className="p-3">銘柄</th>
            <th className="p-3">売買</th>
            <th className="p-3 text-right">株数</th>
            <th className="p-3">元の建玉戦略</th>
            <th className="p-3">理由</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={`${row.created_at}-${row.symbol}-${i}`} className="border-b border-gray-800">
              <td className="p-3 text-xs text-gray-500">{formatEt(row.created_at)}</td>
              <td className="p-3 font-mono text-xs">{row.symbol ?? "—"}</td>
              <td className="p-3 text-xs">{row.side ?? "—"}</td>
              <td className="p-3 text-right text-xs">{row.qty ?? "—"}</td>
              <td className="p-3 text-xs text-gray-400">{row.entry_strategy ?? "—"}</td>
              <td className="p-3 text-xs text-gray-500 max-w-[16rem] truncate" title={row.message ?? ""}>
                {row.message ?? "—"}
              </td>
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
              <td className="p-3 text-xs text-gray-400 max-w-md">
                {ev.side && <span>{ev.side} </span>}
                {ev.qty != null && <span>{ev.qty}株 </span>}
                {ev.message && <span className="text-gray-500">{ev.message} </span>}
                {ev.details && (() => {
                  const summary = summarizeEventDetails(ev.details as Record<string, unknown>);
                  return summary ? <span className="text-cyan-400/90 block mt-0.5">{summary}</span> : null;
                })()}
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

function formatEtMs(iso: string): string {
  const d = new Date(iso);
  const base = d.toLocaleString("ja-JP", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  const ms = String(d.getMilliseconds()).padStart(3, "0");
  return `${base}.${ms}`;
}
