"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { PnlSummary, DailyPnl } from "@/lib/types";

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
  const [summary, setSummary] = useState<PnlSummary | null>(null);
  const [history, setHistory] = useState<DailyPnl[]>([]);
  const [period, setPeriod] = useState("all");
  const [loading, setLoading] = useState(true);

  const load = (p: string) => {
    setPeriod(p);
    return Promise.all([api.getPnlSummary(p), api.getPnlHistory(30)])
      .then(([s, h]) => { setSummary(s); setHistory(h); })
      .catch(console.error);
  };

  useEffect(() => { load("all").finally(() => setLoading(false)); }, []);

  if (loading) return <div className="text-gray-400 p-8">読み込み中...</div>;

  const plColor = (v: number) => v >= 0 ? "text-red-400" : "text-green-400";
  const periodLabels: Record<string, string> = {
    week: "過去7日間", month: "過去30日間", all: "全期間"
  };

  return (
    <div className="max-w-6xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold">損益レポート</h2>
        <p className="text-gray-500 text-sm mt-1">moomoo口座の資産総額・評価損益の集計です。</p>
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
      </div>

      {/* サマリカード */}
      <section>
        <h3 className="text-sm font-bold text-gray-400 mb-3 uppercase tracking-wide">損益サマリ（{periodLabels[period]}）</h3>
        {summary?.account_growth != null && (
          <div className="grid grid-cols-6 gap-4">
            <Card label="資産総額" value={`$${Number(summary?.total_assets || 0).toLocaleString()}`} color="text-white">
              <p className="text-xs text-gray-500 mt-1">口座総額</p>
            </Card>
            <Card label="損益合計" value={`$${Number(summary.account_growth).toFixed(2)}`} color={plColor(Number(summary.account_growth))}>
              <p className="text-xs text-gray-500 mt-1">資産総額 − 基準元本</p>
            </Card>
            <Card label="実現損益" value={`$${(() => {
              const r = summary?.realized_pl_account;
              return r != null ? (Number(r) >= 0 ? "+" : "") + Number(r).toFixed(2) : "-";
            })()}`} color={plColor(Number(summary?.realized_pl_account || 0))}>
              <p className="text-xs text-gray-500 mt-1">損益合計 − 評価損益</p>
            </Card>
            <Card label="評価損益" value={`$${Number(summary?.unrealized_pl || 0).toFixed(2)}`} color="text-yellow-400">
              <p className="text-xs text-gray-500 mt-1">保有中ポジション</p>
            </Card>
            <Card label="取引数" value={`${summary?.total_trades || 0} 回`} color="text-blue-400">
              <p className="text-xs text-gray-500 mt-1">{summary?.total_wins || 0}勝 / {summary?.total_trades - (summary?.total_wins || 0)}敗</p>
            </Card>
            <Card label="勝率" value={`${(Number(summary?.win_rate || 0) * 100).toFixed(0)}%`} color={Number(summary?.win_rate || 0) >= 0.5 ? "text-red-400" : "text-green-400"}>
              <p className="text-xs text-gray-500 mt-1">{summary?.total_trades || 0}回中 {summary?.total_wins || 0}勝</p>
            </Card>
          </div>
        )}
      </section>

      {/* 日次履歴 */}
      <section>
        <h3 className="text-sm font-bold text-gray-400 mb-3 uppercase tracking-wide">日次サマリ（直近14日）</h3>
        <div className="bg-gray-900 rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-gray-400 border-b border-gray-800 text-left">
                <th className="p-3">取引日 (JST, ET)</th>
                <th className="p-3">資産総額</th>
                <th className="p-3">実現損益</th>
                <th className="p-3">評価損益</th>
                <th className="p-3">取引</th>
                <th className="p-3">勝率</th>
              </tr>
            </thead>
            <tbody>
              {history.slice(0, 14).map((d, i) => {
                const dr = dayRange(String(d.date));
                const wr = d.total_trades > 0 ? (d.winning_trades / d.total_trades * 100).toFixed(0) : "-";
                return (
                <tr key={i} className="border-b border-gray-800 hover:bg-gray-800/50">
                  <td className="p-3 text-xs text-gray-400">{dr}</td>
                  <td className="p-3">{d.total_assets != null ? `$${Number(d.total_assets).toLocaleString()}` : "-"}</td>
                  <td className={`p-3 ${plColor(Number(d.realized_pl))}`}>${Number(d.realized_pl).toFixed(2)}</td>
                  <td className={`p-3 ${plColor(Number(d.unrealized_pl))}`}>${Number(d.unrealized_pl).toFixed(2)}</td>
                  <td className="p-3 text-xs">{d.total_trades}回（{d.winning_trades}勝{d.total_trades - d.winning_trades}敗）</td>
                  <td className="p-3">{wr}{wr !== "-" ? "%" : ""}</td>
                </tr>
                );
              })}
              {history.length === 0 && (
                <tr><td colSpan={6} className="p-4 text-gray-500 text-center">データがありません。取引日が進むと記録されます。</td></tr>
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
