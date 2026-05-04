"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import type { BacktestResult } from "@/lib/types";

export default function BacktestPage() {
  const [symbol, setSymbol] = useState("US.AAPL");
  const [shortW, setShortW] = useState(5);
  const [longW, setLongW] = useState(20);
  const [capital, setCapital] = useState(10000);
  const [ktype, setKtype] = useState("K_DAY");
  const [result, setResult] = useState<BacktestResult | null>(null);
  const [compareResults, setCompareResults] = useState<BacktestResult[] | null>(null);
  const [running, setRunning] = useState(false);

  const run = async () => {
    setRunning(true);
    try {
      const r = await api.runBacktest({ symbol, short_window: shortW, long_window: longW, initial_capital: capital, ktype });
      setResult(r);
    } catch (e) { alert("エラー: " + String(e)); }
    setRunning(false);
  };

  const compare = async () => {
    setRunning(true);
    try {
      const r = await api.compareBacktest({ symbol, short_windows: [5, 10, 20], long_windows: [20, 40, 60], ktype });
      setCompareResults(r.results);
    } catch (e) { alert("エラー: " + String(e)); }
    setRunning(false);
  };

  const plColor = (v: number) => v >= 0 ? "text-green-400" : "text-red-400";

  return (
    <div className="max-w-6xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold">バックテスト</h2>
        <p className="text-gray-500 text-sm mt-1">
          過去のローソク足データを使って売買戦略をシミュレーションし、パフォーマンス指標を算出します。
          実際の資金を使わずに戦略の有効性を検証できます。
        </p>
      </div>

      {/* 実行フォーム */}
      <section className="bg-gray-900 rounded-lg p-5 space-y-4">
        <h3 className="font-bold">テスト条件を設定</h3>
        <p className="text-xs text-gray-500 -mt-2">
          戦略: SMAクロスオーバー（短期MAが長期MAを上抜けたら買い、下抜けたら売り）
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div>
            <label className="text-xs text-gray-400 mb-1 block">銘柄コード</label>
            <input className="w-full bg-gray-800 rounded p-2.5 text-sm" placeholder="US.AAPL" value={symbol}
              onChange={e => setSymbol(e.target.value.toUpperCase())} />
          </div>
          <div>
            <label className="text-xs text-gray-400 mb-1 block">短期MA期間</label>
            <input className="w-full bg-gray-800 rounded p-2.5 text-sm" type="number" min="2" max="200" value={shortW}
              onChange={e => setShortW(Number(e.target.value))} />
            <p className="text-[10px] text-gray-500 mt-0.5">小さいほど敏感に反応</p>
          </div>
          <div>
            <label className="text-xs text-gray-400 mb-1 block">長期MA期間</label>
            <input className="w-full bg-gray-800 rounded p-2.5 text-sm" type="number" min="3" max="500" value={longW}
              onChange={e => setLongW(Number(e.target.value))} />
            <p className="text-[10px] text-gray-500 mt-0.5">大きいほど大きなトレンドを捉える</p>
          </div>
          <div>
            <label className="text-xs text-gray-400 mb-1 block">初期資金 ($)</label>
            <input className="w-full bg-gray-800 rounded p-2.5 text-sm" type="number" min="100" value={capital}
              onChange={e => setCapital(Number(e.target.value))} />
          </div>
          <div>
            <label className="text-xs text-gray-400 mb-1 block">ローソク足種別</label>
            <select className="w-full bg-gray-800 rounded p-2.5 text-sm" value={ktype}
              onChange={e => setKtype(e.target.value)}>
              <option value="K_1M">1分足</option>
              <option value="K_5M">5分足</option>
              <option value="K_15M">15分足</option>
              <option value="K_30M">30分足</option>
              <option value="K_60M">1時間足</option>
              <option value="K_DAY">日足</option>
            </select>
          </div>
        </div>
        <div className="flex gap-3">
          <button onClick={run} disabled={running}
            className="px-6 py-2.5 rounded bg-blue-700 hover:bg-blue-600 disabled:opacity-50 text-sm font-bold transition-colors">
            {running ? "実行中..." : "この条件でテスト実行"}
          </button>
          <button onClick={compare} disabled={running}
            className="px-6 py-2.5 rounded bg-gray-700 hover:bg-gray-600 disabled:opacity-50 text-sm font-bold transition-colors">
            {running ? "実行中..." : "全パラメータを比較"}
          </button>
        </div>
      </section>

      {/* 単一結果 */}
      {result && (
        <section>
          <h3 className="text-sm font-bold text-gray-400 mb-3 uppercase tracking-wide">
            テスト結果: SMA({result.strategy_params.short_window}, {result.strategy_params.long_window}) — {result.symbol}
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Metric label="総リターン" value={`${result.total_return_pct.toFixed(2)}%`} color={plColor(result.total_return_pct)} />
            <Metric label="総取引回数" value={`${result.total_trades}回`} color="text-white" />
            <Metric label="勝率" value={`${result.win_rate.toFixed(0)}%`} color={result.win_rate >= 50 ? "text-green-400" : "text-red-400"} />
            <Metric label="最大ドローダウン" value={`${result.max_drawdown_pct.toFixed(2)}%`} color="text-red-400" />
            <Metric label="プロフィットファクター" value={result.profit_factor.toFixed(2)} color={result.profit_factor >= 1 ? "text-green-400" : "text-red-400"} />
            <Metric label="平均損益/回" value={`$${result.avg_return_per_trade.toFixed(2)}`} color={plColor(result.avg_return_per_trade)} />
            <Metric label="最終資金" value={`$${result.final_capital.toFixed(2)}`} color={plColor(result.final_capital - result.initial_capital)} />
            <Metric label="テスト期間" value={`${result.start_date?.slice(0, 10) || "?"} → ${result.end_date?.slice(0, 10) || "?"}`} color="text-gray-400" />
          </div>
          <div className="mt-3 p-3 bg-gray-900 rounded-lg text-xs text-gray-500 space-y-1">
            <p><strong className="text-gray-400">勝率:</strong> 全取引のうち利益が出た割合。50%以上が目安。</p>
            <p><strong className="text-gray-400">プロフィットファクター:</strong> 総利益÷総損失。1.0以上で利益超過。2.0以上が理想的。</p>
            <p><strong className="text-gray-400">最大ドローダウン:</strong> ピークからの最大下落率。小さいほど安定した運用。</p>
            <p><strong className="text-gray-400">総リターン:</strong> 初期資金に対する最終資金の増減率。</p>
          </div>
        </section>
      )}

      {/* 比較結果 */}
      {compareResults && (
        <section>
          <h3 className="text-sm font-bold text-gray-400 mb-3 uppercase tracking-wide">
            戦略パラメータ比較（{symbol} / 総リターン降順）
          </h3>
          <div className="bg-gray-900 rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-gray-400 border-b border-gray-800 text-left">
                  <th className="p-3">SMA(短, 長)</th>
                  <th className="p-3">総リターン</th>
                  <th className="p-3">取引回数</th>
                  <th className="p-3">勝率</th>
                  <th className="p-3">PF</th>
                  <th className="p-3">最大DD</th>
                  <th className="p-3">最終資金</th>
                </tr>
              </thead>
              <tbody>
                {compareResults.map((r, i) => (
                  <tr key={i} className={`border-b border-gray-800 hover:bg-gray-800/50 ${i === 0 ? "bg-blue-900/20" : ""}`}>
                    <td className="p-3 font-bold">({r.strategy_params.short_window}, {r.strategy_params.long_window})</td>
                    <td className={`p-3 font-bold ${plColor(r.total_return_pct)}`}>{r.total_return_pct.toFixed(1)}%</td>
                    <td className="p-3">{r.total_trades}回</td>
                    <td className="p-3">{r.win_rate.toFixed(0)}%</td>
                    <td className="p-3">{r.profit_factor.toFixed(2)}</td>
                    <td className="p-3 text-red-400">{r.max_drawdown_pct.toFixed(1)}%</td>
                    <td className="p-3">${r.final_capital.toFixed(0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-gray-500 mt-2">※ 1行目（青背景）が最も総リターンの高いパラメータ組み合わせです。</p>
        </section>
      )}
    </div>
  );
}

function Metric({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="bg-gray-900 rounded-lg p-3">
      <div className="text-xs text-gray-500">{label}</div>
      <div className={`text-lg font-bold ${color}`}>{value}</div>
    </div>
  );
}
