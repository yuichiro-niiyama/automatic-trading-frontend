"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { DailyPnl, PnlSummary } from "@/lib/types";

const dayRange = (dateStr: string) => {
  const d = new Date(dateStr + "T00:00:00");
  const isEDT = d.getMonth() >= 2 && d.getMonth() <= 10;
  const off = isEDT ? 13 : 14; // ET→JST offset

  // ET 4:00 → JST
  const jstStart = new Date(d);
  jstStart.setHours(d.getHours() + off + 4, 0, 0, 0);

  // ET 20:00 → JST (= next day)
  const jstEnd = new Date(d);
  jstEnd.setDate(d.getDate() + 1);
  jstEnd.setHours(off + 20 - 24, 0, 0, 0);

  const fmt = (dt: Date) =>
    `${dt.getMonth() + 1}/${dt.getDate()} ${String(dt.getHours()).padStart(2, "0")}:${String(dt.getMinutes()).padStart(2, "0")}`;
  const tz = isEDT ? "EDT" : "EST";
  return `${fmt(jstStart)} 〜 ${fmt(jstEnd)} JST（ET 4:00〜20:00 ${tz}）`;
};

export default function PnlPage() {
  const [today, setToday] = useState<DailyPnl | null>(null);
  const [summary, setSummary] = useState<PnlSummary | null>(null);
  const [history, setHistory] = useState<DailyPnl[]>([]);
  const [period, setPeriod] = useState("all");
  const [loading, setLoading] = useState(true);
  const [rebuilding, setRebuilding] = useState(false);

  const load = (p: string) => {
    setPeriod(p);
    const days = p === "week" ? 7 : p === "month" ? 30 : 90;
    return Promise.all([
      api.getTodayPnl(),
      api.getPnlSummary(p),
      api.getPnlHistory(days),
    ])
      .then(([t, s, h]) => { setToday(t); setSummary(s); setHistory(h); })
      .catch(console.error);
  };

  useEffect(() => {
    (async () => {
      try {
        await load("all");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <div className="text-gray-400 p-8">読み込み中...</div>;

  const plColor = (v: number) => v >= 0 ? "text-red-400" : "text-green-400";
  const periodLabels: Record<string, string> = {
    week: "過去7日間", month: "過去30日間", all: "全期間"
  };
  const historyMaxRows = period === "week" ? 7 : period === "month" ? 30 : 90;

  const rebuildHistory = async () => {
    const value = prompt("再集計する日数を入力してください（1-3650）", "3650");
    if (value == null) return;
    const days = Number(value);
    if (!Number.isInteger(days) || days < 1 || days > 3650) {
      alert("日数は 1 〜 3650 の整数で入力してください。");
      return;
    }
    setRebuilding(true);
    try {
      const r = await api.rebuildPnlHistory(days);
      await load(period);
      alert(`${r.message}\n更新日数: ${r.updated_days}\n期間: ${r.from_date ?? "-"} 〜 ${r.to_date ?? "-"}`);
    } catch (e) {
      alert("再集計に失敗しました: " + String(e));
    } finally {
      setRebuilding(false);
    }
  };

  // ダッシュボードと同一定義の前日比%（today.total_pl / prev_day_assets）。
  const todayChangePct = (() => {
    const base = today?.prev_day_assets;
    const diff = today?.total_pl;
    if (base == null || diff == null || Number(base) === 0) return null;
    return (Number(diff) / Number(base)) * 100;
  })();

  return (
    <div className="max-w-6xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold">損益レポート</h2>
        <p className="text-gray-500 text-sm mt-1">moomoo口座の資産・損益の集計（moomoo整合）。</p>
        <p className="text-gray-600 text-xs mt-2">
          取引日は <strong className="text-gray-400">プレマーケット開始(ET 4:00) 〜 アフターマーケット終了(ET 20:00)</strong> です。
        </p>
      </div>

      {/* 期間切替 */}
      <div className="flex gap-2 items-center">
        <span className="text-sm text-gray-400 mr-2">集計期間:</span>
        {Object.entries(periodLabels).map(([key, label]) => (
          <button key={key} onClick={() => load(key)}
            className={`px-4 py-2 rounded text-sm font-bold transition-colors ${
              period === key ? "bg-blue-700 text-white" : "bg-gray-700 hover:bg-gray-600 text-gray-300"
            }`}>
            {label}
          </button>
        ))}
        <button
          onClick={rebuildHistory}
          disabled={rebuilding}
          className="ml-2 px-4 py-2 rounded text-sm font-bold bg-amber-700 hover:bg-amber-600 disabled:opacity-50 transition-colors"
        >
          {rebuilding ? "再集計中..." : "履歴を再集計"}
        </button>
      </div>

      {/* 本日サマリ（ダッシュボードと同一定義） */}
      <section>
        <h3 className="text-sm font-bold text-gray-400 mb-3 uppercase tracking-wide">
          本日サマリ {today?.date ? <span className="text-xs text-gray-600 normal-case">（{dayRange(String(today.date))}）</span> : null}
        </h3>
        {today && (
          <div className="grid grid-cols-4 gap-4">
            <Card label="資産総額" value={`$${Number(today.total_assets || 0).toLocaleString()}`} color="text-white">
              <p className="text-xs text-gray-500 mt-1">moomoo口座の総額</p>
            </Card>
            <Card label="前日比" value={`$${(() => {
              const d = today.total_pl;
              return d != null ? (Number(d) >= 0 ? "+" : "") + Number(d).toFixed(2) : "-";
            })()}`} color={plColor(Number(today.total_pl || 0))}>
              <p className="text-xs text-gray-500 mt-1">moomoo today_pl_val</p>
            </Card>
            <Card label="前日比%" value={todayChangePct != null
              ? `${todayChangePct >= 0 ? "+" : ""}${todayChangePct.toFixed(2)}%`
              : "-"
            } color={plColor(todayChangePct ?? 0)}>
              <p className="text-xs text-gray-500 mt-1">前日資産：${today.prev_day_assets != null ? Number(today.prev_day_assets).toLocaleString() : "-"}</p>
            </Card>
            <Card label="評価損益" value={`$${Number(today.unrealized_pl || 0).toFixed(2)}`} color="text-yellow-400">
              <p className="text-xs text-gray-500 mt-1">保有中ポジション</p>
            </Card>
            <Card label="実現損益" value={`$${(() => {
              const r = today.realized_pl;
              return r != null ? (Number(r) >= 0 ? "+" : "") + Number(r).toFixed(2) : "-";
            })()}`} color={plColor(Number(today.realized_pl || 0))}>
              <p className="text-xs text-gray-500 mt-1">moomoo履歴から再構築</p>
            </Card>
            <Card label="本日の取引数" value={`${today.total_trades || 0} 回`} color="text-blue-400">
              <p className="text-xs text-gray-500 mt-1">{today.winning_trades || 0}勝 / {(today.total_trades || 0) - (today.winning_trades || 0)}敗</p>
            </Card>
            <Card label="本日の勝率" value={`${(() => {
              const total = Number(today.total_trades || 0);
              const wins = Number(today.winning_trades || 0);
              if (total <= 0) return "0";
              return ((wins / total) * 100).toFixed(0);
            })()}%`} color={(() => {
              const total = Number(today.total_trades || 0);
              const wins = Number(today.winning_trades || 0);
              return total > 0 && (wins / total) >= 0.5 ? "text-red-400" : "text-green-400";
            })()}>
              <p className="text-xs text-gray-500 mt-1">{today.total_trades || 0}回中 {today.winning_trades || 0}勝</p>
            </Card>
          </div>
        )}
      </section>

      {/* 期間サマリ（期間切替に連動） */}
      <section>
        <h3 className="text-sm font-bold text-gray-400 mb-3 uppercase tracking-wide">
          期間サマリ <span className="text-xs text-gray-600 normal-case">（{periodLabels[period]}）</span>
        </h3>
        {summary && (
          <div className="grid grid-cols-4 gap-4">
            <Card label="累計実現損益" value={`$${(() => {
              const r = summary.realized_pl;
              return (Number(r) >= 0 ? "+" : "") + Number(r).toFixed(2);
            })()}`} color={plColor(Number(summary.realized_pl || 0))}>
              <p className="text-xs text-gray-500 mt-1">moomoo履歴から再構築</p>
            </Card>
            <Card label="累計取引数" value={`${summary.total_trades} 回`} color="text-blue-400">
              <p className="text-xs text-gray-500 mt-1">{summary.total_wins}勝 / {summary.total_trades - summary.total_wins}敗</p>
            </Card>
            <Card label="勝率" value={`${(Number(summary.win_rate) * 100).toFixed(0)}%`}
              color={Number(summary.win_rate) >= 0.5 ? "text-red-400" : "text-green-400"}>
              <p className="text-xs text-gray-500 mt-1">{summary.total_trades}回中 {summary.total_wins}勝</p>
            </Card>
            <Card label="期間内の現在評価損益" value={`$${Number(summary.unrealized_pl || 0).toFixed(2)}`} color="text-yellow-400">
              <p className="text-xs text-gray-500 mt-1">現時点の保有ポジション</p>
            </Card>
          </div>
        )}
      </section>

      {/* 銘柄別パフォーマンス */}
      <section>
        <h3 className="text-sm font-bold text-gray-400 mb-3 uppercase tracking-wide">
          銘柄別パフォーマンス <span className="text-xs text-gray-600 normal-case">（{periodLabels[period]}）</span>
        </h3>
        <div className="bg-gray-900 rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-gray-400 border-b border-gray-800 text-left">
                <th className="p-3">銘柄</th>
                <th className="p-3">取引数</th>
                <th className="p-3">勝/負</th>
                <th className="p-3">勝率</th>
                <th className="p-3">実現損益</th>
                <th className="p-3">1取引平均</th>
              </tr>
            </thead>
            <tbody>
              {(summary?.by_symbol ?? []).map((s) => (
                <tr key={s.symbol} className="border-b border-gray-800 hover:bg-gray-800/50">
                  <td className="p-3 font-bold">{s.symbol}</td>
                  <td className="p-3">{s.total_trades}</td>
                  <td className="p-3 text-xs">{s.winning_trades}勝 / {s.losing_trades}敗</td>
                  <td className="p-3">{(Number(s.win_rate) * 100).toFixed(0)}%</td>
                  <td className={`p-3 ${plColor(Number(s.total_realized_pl))}`}>${Number(s.total_realized_pl).toFixed(2)}</td>
                  <td className={`p-3 ${plColor(Number(s.avg_profit_per_trade))}`}>${Number(s.avg_profit_per_trade).toFixed(2)}</td>
                </tr>
              ))}
              {(!summary?.by_symbol || summary.by_symbol.length === 0) && (
                <tr><td colSpan={6} className="p-4 text-gray-500 text-center">データがありません。</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* 日次履歴 */}
      <section>
        <h3 className="text-sm font-bold text-gray-400 mb-3 uppercase tracking-wide">
          日次サマリ <span className="text-xs text-gray-600 normal-case">（{periodLabels[period]}）</span>
        </h3>
        <p className="text-xs text-gray-600 mb-2">
          ※ moomoo は過去日の評価損益スナップショットを提供しないため、過去日は実現損益＝日次損益として表示します。
        </p>
        <div className="bg-gray-900 rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-gray-400 border-b border-gray-800 text-left">
                <th className="p-3">取引日 (JST, ET)</th>
                <th className="p-3">資産総額</th>
                <th className="p-3">日次損益</th>
                <th className="p-3">取引</th>
                <th className="p-3">勝率</th>
              </tr>
            </thead>
            <tbody>
              {history.slice(0, historyMaxRows).map((d, i) => {
                const dr = dayRange(String(d.date));
                const wr = d.total_trades > 0 ? (d.winning_trades / d.total_trades * 100).toFixed(0) : "-";
                const dailyPl = Number(d.total_pl);
                return (
                <tr key={i} className="border-b border-gray-800 hover:bg-gray-800/50">
                  <td className="p-3 text-xs text-gray-400">{dr}</td>
                  <td className="p-3">{d.total_assets != null ? `$${Number(d.total_assets).toLocaleString()}` : "-"}</td>
                  <td className={`p-3 ${plColor(dailyPl)}`}>${dailyPl.toFixed(2)}</td>
                  <td className="p-3 text-xs">{d.total_trades}回（{d.winning_trades}勝{d.total_trades - d.winning_trades}敗）</td>
                  <td className="p-3">{wr}{wr !== "-" ? "%" : ""}</td>
                </tr>
                );
              })}
              {history.length === 0 && (
                <tr><td colSpan={5} className="p-4 text-gray-500 text-center">データがありません。取引日が進むと記録されます。</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function Card({ label, value, color, children }: { label: string; value: string; color: string; children?: React.ReactNode }) {
  return (
    <div className="bg-gray-900 rounded-lg p-4">
      <div className="text-xs text-gray-500 mb-1">{label}</div>
      <div className={`text-xl font-bold ${color}`}>{value}</div>
      {children}
    </div>
  );
}
