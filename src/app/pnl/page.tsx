"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { PnlSummary, DailyPnl, SymbolPerformance } from "@/lib/types";

const dayRangeJST = (dateStr: string) => {
  const d = new Date(dateStr + "T00:00:00");
  const start = new Date(d);
  start.setHours(start.getHours() + 6);
  const end = new Date(d);
  end.setDate(end.getDate() + 1);
  end.setHours(end.getHours() + 6);
  const fmt = (dt: Date) =>
    `${dt.getMonth() + 1}/${dt.getDate()} ${String(dt.getHours()).padStart(2, "0")}:${String(dt.getMinutes()).padStart(2, "0")}`;
  return `${fmt(start)} 〜 ${fmt(end)} JST`;
};

export default function PnlPage() {
  const [summary, setSummary] = useState<PnlSummary | null>(null);
  const [history, setHistory] = useState<DailyPnl[]>([]);
  const [bySymbol, setBySymbol] = useState<SymbolPerformance[]>([]);
  const [period, setPeriod] = useState("all");
  const [loading, setLoading] = useState(true);

  const load = (p: string) => {
    setPeriod(p);
    return Promise.all([api.getPnlSummary(p), api.getPnlHistory(30), api.getPnlBySymbol()])
      .then(([s, h, sym]) => { setSummary(s); setHistory(h); setBySymbol(sym); })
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
        <p className="text-gray-500 text-sm mt-1">実現損益・含み損益の集計と、銘柄別・戦略別のパフォーマンス分析です。</p>
        <p className="text-gray-600 text-xs mt-2">
          取引日は <strong className="text-gray-400">UTC 21:00</strong> 区切り（日本時間 翌6:00 までが同一取引日）です。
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
        <div className="grid grid-cols-4 gap-4">
          <Card label="実現損益（確定済み）" value={`$${Number(summary?.realized_pl || 0).toFixed(2)}`} color={plColor(Number(summary?.realized_pl || 0))}>
            <p className="text-xs text-gray-500 mt-1">約定済みの売買による確定損益</p>
          </Card>
          <Card label="含み損益（評価額）" value={`$${Number(summary?.unrealized_pl || 0).toFixed(2)}`} color="text-yellow-400">
            <p className="text-xs text-gray-500 mt-1">保有ポジションの評価損益</p>
          </Card>
          <Card label="合計損益" value={`$${Number(summary?.total_pl || 0).toFixed(2)}`} color={plColor(Number(summary?.total_pl || 0))}>
            <p className="text-xs text-gray-500 mt-1">実現＋含みの合計</p>
          </Card>
          <Card label="総取引数" value={`${summary?.total_trades || 0} 回`} color="text-blue-400">
            <p className="text-xs text-gray-500 mt-1">期間内の約定済み売り注文数</p>
          </Card>
        </div>
      </section>

      {/* 銘柄別パフォーマンス */}
      <section>
        <h3 className="text-sm font-bold text-gray-400 mb-3 uppercase tracking-wide">銘柄別パフォーマンス</h3>
        {bySymbol.length ? (
          <div className="bg-gray-900 rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-gray-400 border-b border-gray-800 text-left">
                  <th className="p-3">銘柄</th>
                  <th className="p-3">取引回数</th>
                  <th className="p-3">勝ち/負け</th>
                  <th className="p-3">勝率</th>
                  <th className="p-3">累積損益</th>
                  <th className="p-3">平均損益/回</th>
                </tr>
              </thead>
              <tbody>
                {bySymbol.map(s => (
                  <tr key={s.symbol} className="border-b border-gray-800 hover:bg-gray-800/50">
                    <td className="p-3 font-bold">{s.symbol}</td>
                    <td className="p-3">{s.total_trades}回</td>
                    <td className="p-3">
                      <span className="text-red-400">{s.winning_trades}勝</span>
                      <span className="text-gray-500 mx-1">/</span>
                      <span className="text-green-400">{s.losing_trades}負</span>
                    </td>
                    <td className="p-3">{(Number(s.win_rate) * 100).toFixed(0)}%</td>
                    <td className={`p-3 font-bold ${plColor(Number(s.total_realized_pl))}`}>
                      ${Number(s.total_realized_pl).toFixed(2)}
                    </td>
                    <td className={`p-3 ${plColor(Number(s.avg_profit_per_trade))}`}>
                      ${Number(s.avg_profit_per_trade).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="bg-gray-900 rounded-lg p-4 text-gray-500 text-sm">データがありません。取引が発生すると表示されます。</div>
        )}
      </section>

      {/* 戦略別パフォーマンス */}
      {summary?.by_strategy && summary.by_strategy.length > 0 && (
        <section>
          <h3 className="text-sm font-bold text-gray-400 mb-3 uppercase tracking-wide">戦略別パフォーマンス</h3>
          <div className="bg-gray-900 rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-gray-400 border-b border-gray-800 text-left">
                  <th className="p-3">戦略名</th>
                  <th className="p-3">取引回数</th>
                  <th className="p-3">勝ち数</th>
                  <th className="p-3">勝率</th>
                  <th className="p-3">累積損益</th>
                </tr>
              </thead>
              <tbody>
                {summary.by_strategy.map((s, i) => (
                  <tr key={i} className="border-b border-gray-800 hover:bg-gray-800/50">
                    <td className="p-3 font-bold">{s.strategy_name}</td>
                    <td className="p-3">{s.total_trades}回</td>
                    <td className="p-3 text-red-400">{s.winning_trades}</td>
                    <td className="p-3">{(s.win_rate * 100).toFixed(0)}%</td>
                    <td className={`p-3 font-bold ${plColor(Number(s.total_realized_pl))}`}>
                      ${Number(s.total_realized_pl).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* 日次履歴 */}
      <section>
        <h3 className="text-sm font-bold text-gray-400 mb-3 uppercase tracking-wide">日次損益履歴（直近14日）</h3>
        <div className="bg-gray-900 rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-gray-400 border-b border-gray-800 text-left">
                <th className="p-3">取引時間 (JST)</th>
                <th className="p-3">実現損益</th>
                <th className="p-3">含み損益</th>
                <th className="p-3">合計</th>
              </tr>
            </thead>
            <tbody>
              {history.slice(0, 14).map((d, i) => (
                <tr key={i} className="border-b border-gray-800 hover:bg-gray-800/50">
                  <td className="p-3 text-xs text-gray-400">{dayRangeJST(String(d.date))}</td>
                  <td className={`p-3 ${plColor(Number(d.realized_pl))}`}>${Number(d.realized_pl).toFixed(2)}</td>
                  <td className="p-3 text-yellow-400">${Number(d.unrealized_pl).toFixed(2)}</td>
                  <td className={`p-3 font-bold ${plColor(Number(d.total_pl))}`}>${Number(d.total_pl).toFixed(2)}</td>
                </tr>
              ))}
              {history.length === 0 && (
                <tr><td colSpan={4} className="p-4 text-gray-500 text-center">データがありません</td></tr>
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
