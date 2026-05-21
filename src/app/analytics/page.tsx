"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import type {
  StrategyTuningScore,
  SymbolTuningScore,
  TradeAnalyticsEvent,
  TuningRecommendation,
  TuningSummary,
} from "@/lib/types";

const DAY_OPTIONS = [7, 14, 30, 60, 90];

const STRATEGY_DISPLAY_NAMES: Record<string, string> = {
  "リスク決済（損切・利確）": "損切・利確（Botリスク管理）",
};

const RECOMMENDATION_LABELS: Record<TuningRecommendation, { label: string; desc: string; className: string }> = {
  keep_watch: {
    label: "様子見",
    desc: "データが少ないため判断保留",
    className: "bg-gray-700 text-gray-300",
  },
  keep_priority: {
    label: "優先維持",
    desc: "利確率が高い。監視・セットに残す",
    className: "bg-green-900 text-green-200",
  },
  consider_remove: {
    label: "外す候補",
    desc: "損切が多い。監視リストから外す検討",
    className: "bg-red-900 text-red-200",
  },
  keep: {
    label: "現状維持",
    desc: "大きな変更は不要",
    className: "bg-blue-900 text-blue-200",
  },
  tighten_filters: {
    label: "フィルタ強化",
    desc: "シグナルを厳しくする検討",
    className: "bg-orange-900 text-orange-200",
  },
};

const EVENT_LABELS: Record<string, string> = {
  SIGNAL_BUY: "シグナル買い",
  SIGNAL_SELL: "シグナル売り",
  ORDER_CREATED: "注文作成",
  ORDER_FILLED: "約定",
  ORDER_REJECTED: "注文拒否",
  STOP_LOSS_TRIGGERED: "損切",
  TAKE_PROFIT_TRIGGERED: "利確",
};

export default function AnalyticsPage() {
  const [days, setDays] = useState(30);
  const [summary, setSummary] = useState<TuningSummary | null>(null);
  const [events, setEvents] = useState<TradeAnalyticsEvent[]>([]);
  const [tab, setTab] = useState<"summary" | "events">("summary");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(() => {
    setLoading(true);
    setError(null);
    Promise.all([
      api.getTuningSummary(days),
      api.getAnalyticsEvents({ days: Math.min(days, 30), limit: 150 }),
    ])
      .then(([s, ev]) => {
        setSummary(s);
        setEvents(ev);
      })
      .catch((e) => setError(String(e)))
      .finally(() => setLoading(false));
  }, [days]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const removeCandidates = summary?.by_symbol.filter((r) => r.recommendation === "consider_remove") ?? [];
  const prioritySymbols = summary?.by_symbol.filter((r) => r.recommendation === "keep_priority") ?? [];

  return (
    <div className="max-w-6xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold">チューニング分析</h2>
        <p className="text-gray-500 text-sm mt-1">
          Bot 運用中に自動収集したシグナル・注文・損切利確から、銘柄と戦略の調整案を表示します。
          手動でのデータ取り込みは不要です。
        </p>
      </div>

      <section className="flex flex-wrap items-center gap-3">
        <span className="text-sm text-gray-400">集計期間</span>
        {DAY_OPTIONS.map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => setDays(d)}
            className={`px-3 py-1.5 rounded text-sm font-bold ${
              days === d ? "bg-blue-700 text-white" : "bg-gray-800 text-gray-400 hover:bg-gray-700"
            }`}
          >
            {d}日
          </button>
        ))}
        <button
          type="button"
          onClick={refresh}
          className="ml-auto px-4 py-1.5 rounded bg-gray-800 hover:bg-gray-700 text-sm"
        >
          更新
        </button>
      </section>

      {loading && <div className="text-gray-400">読み込み中...</div>}
      {error && (
        <div className="bg-red-900/40 border border-red-800 rounded-lg p-4 text-red-200 text-sm">
          取得エラー: {error}
          <p className="mt-2 text-gray-400">
            バックエンドが起動しているか、`task migrate` 済みか確認してください。
          </p>
        </div>
      )}

      {summary && !loading && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <StatCard label="総イベント" value={String(summary.total_events)} />
            <StatCard
              label="集計開始"
              value={new Date(summary.since).toLocaleDateString("ja-JP")}
            />
            <StatCard label="銘柄数" value={String(summary.by_symbol.length)} />
            <StatCard label="戦略数" value={String(summary.by_strategy.length)} />
          </div>

          {(removeCandidates.length > 0 || prioritySymbols.length > 0) && (
            <section className="bg-gray-900 rounded-lg p-4 space-y-2">
              <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wide">クイック提案</h3>
              {prioritySymbols.length > 0 && (
                <p className="text-sm text-green-300">
                  優先維持: {prioritySymbols.map((r) => r.symbol).join(", ")}
                </p>
              )}
              {removeCandidates.length > 0 && (
                <p className="text-sm text-red-300">
                  外す候補: {removeCandidates.map((r) => r.symbol).join(", ")}
                </p>
              )}
              <p className="text-xs text-gray-500">
                戦略セットの編集は
                <a href="/strategy-sets" className="text-blue-400 hover:underline mx-1">
                  戦略セット
                </a>
                画面から行えます。
              </p>
            </section>
          )}

          <div className="flex gap-2 border-b border-gray-800 pb-1">
            <TabButton active={tab === "summary"} onClick={() => setTab("summary")}>
              銘柄・戦略
            </TabButton>
            <TabButton active={tab === "events"} onClick={() => setTab("events")}>
              イベント履歴（{events.length}件）
            </TabButton>
          </div>

          {tab === "summary" && (
            <div className="space-y-8">
              <TuningTable title="銘柄別" rows={summary.by_symbol} kind="symbol" />
              <TuningTable title="戦略別" rows={summary.by_strategy} kind="strategy" />
            </div>
          )}

          {tab === "events" && <EventsTable events={events} />}

          {summary.notes.length > 0 && (
            <ul className="text-xs text-gray-500 space-y-1 list-disc list-inside">
              {summary.notes.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-gray-900 rounded-lg p-4">
      <div className="text-xs text-gray-500">{label}</div>
      <div className="text-xl font-bold mt-1">{value}</div>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-4 py-2 text-sm font-bold rounded-t ${
        active ? "bg-gray-800 text-white" : "text-gray-500 hover:text-gray-300"
      }`}
    >
      {children}
    </button>
  );
}

function RecommendationBadge({ rec }: { rec: TuningRecommendation }) {
  const meta = RECOMMENDATION_LABELS[rec] ?? RECOMMENDATION_LABELS.keep;
  return (
    <span
      className={`px-2 py-0.5 rounded text-xs font-bold ${meta.className}`}
      title={meta.desc}
    >
      {meta.label}
    </span>
  );
}

function TuningTable({
  title,
  rows,
  kind,
}: {
  title: string;
  rows: SymbolTuningScore[] | StrategyTuningScore[];
  kind: "symbol" | "strategy";
}) {
  return (
    <section>
      <h3 className="text-sm font-bold text-gray-400 mb-3 uppercase tracking-wide">{title}</h3>
      <div className="bg-gray-900 rounded-lg overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-gray-400 border-b border-gray-800 text-left">
              <th className="p-3">{kind === "symbol" ? "銘柄" : "戦略"}</th>
              <th className="p-3 text-right">損切</th>
              <th className="p-3 text-right">利確</th>
              <th className="p-3 text-right">利確率</th>
              <th className="p-3 text-right">シグナル</th>
              <th className="p-3 text-right">注文</th>
              <th className="p-3">提案</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const rawName = kind === "symbol" ? (row as SymbolTuningScore).symbol : (row as StrategyTuningScore).strategy_name;
              const name = STRATEGY_DISPLAY_NAMES[rawName] ?? rawName;
              return (
                <tr key={name} className="border-b border-gray-800 hover:bg-gray-800/50">
                  <td className="p-3 font-mono text-xs">{name}</td>
                  <td className="p-3 text-right text-red-300">{row.stop_loss}</td>
                  <td className="p-3 text-right text-green-300">{row.take_profit}</td>
                  <td className="p-3 text-right">
                    {row.tp_rate_pct != null ? `${row.tp_rate_pct}%` : "—"}
                  </td>
                  <td className="p-3 text-right text-gray-400">{row.signals}</td>
                  <td className="p-3 text-right text-gray-400">{row.orders}</td>
                  <td className="p-3">
                    <RecommendationBadge rec={row.recommendation} />
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="p-6 text-center text-gray-500">
                  まだデータがありません。Bot を起動して運用すると自動で記録されます。
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function EventsTable({ events }: { events: TradeAnalyticsEvent[] }) {
  return (
    <section className="bg-gray-900 rounded-lg overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-gray-400 border-b border-gray-800 text-left">
            <th className="p-3 whitespace-nowrap">日時</th>
            <th className="p-3">種別</th>
            <th className="p-3">銘柄</th>
            <th className="p-3">戦略</th>
            <th className="p-3">詳細</th>
          </tr>
        </thead>
        <tbody>
          {events.map((ev) => (
            <tr key={ev.id} className="border-b border-gray-800 hover:bg-gray-800/50">
              <td className="p-3 text-gray-500 text-xs whitespace-nowrap">
                {new Date(ev.created_at).toLocaleString("ja-JP")}
              </td>
              <td className="p-3 text-xs">{EVENT_LABELS[ev.event_type] ?? ev.event_type}</td>
              <td className="p-3 font-mono text-xs">{ev.symbol ?? "—"}</td>
              <td className="p-3 text-xs text-gray-400 max-w-[12rem] truncate" title={ev.strategy_name ?? ""}>
                {ev.strategy_name ?? "—"}
              </td>
              <td className="p-3 text-xs text-gray-400">
                {ev.side && <span>{ev.side} </span>}
                {ev.qty != null && <span>qty={ev.qty} </span>}
                {ev.change_pct != null && <span>({ev.change_pct}%)</span>}
                {ev.message && <span className="block text-gray-500 truncate max-w-xs">{ev.message}</span>}
              </td>
            </tr>
          ))}
          {events.length === 0 && (
            <tr>
              <td colSpan={5} className="p-6 text-center text-gray-500">
                イベントがありません
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </section>
  );
}
