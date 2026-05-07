"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { PositionSummary } from "@/lib/types";

export default function PositionsPage() {
  const [data, setData] = useState<PositionSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [intervalSec, setIntervalSec] = useState(10);
  const [togglingSymbol, setTogglingSymbol] = useState<string | null>(null);

  const refresh = async (withIndicator = true) => {
    if (withIndicator) setRefreshing(true);
    try { await api.getPositions().then(setData); } catch (e) { console.error(e); }
    finally { if (withIndicator) setRefreshing(false); }
  };
  useEffect(() => {
    (async () => {
      try {
        await refresh(false);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (!autoRefresh) return;
    const id = setInterval(refresh, intervalSec * 1000);
    return () => clearInterval(id);
  }, [autoRefresh, intervalSec]);

  const closeAll = async () => {
    if (!confirm(
      "【全ポジション決済】\n\n" +
      "現在保有している全ポジションを成行注文で決済します。\n" +
      "市場時間外の場合、注文は提出されますが約定は市場再開後になります。\n\n" +
      "実行しますか？"
    )) return;
    try {
      const r = await api.closeAllPositions("manual");
      alert(`決済完了: ${r.closed_count}件成功, ${r.failed_count}件失敗\n${r.failed_symbols.length ? "失敗銘柄: " + r.failed_symbols.join(", ") : ""}`);
      refresh();
    } catch (e) { alert("エラー: " + String(e)); }
  };

  const toggleAutoTrade = async (symbol: string, currentEnabled: boolean) => {
    const nextEnabled = !currentEnabled;
    setTogglingSymbol(symbol);
    try {
      await api.setPositionAutoTrade(symbol, nextEnabled);
      setData(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          positions: prev.positions.map(pos =>
            pos.symbol === symbol
              ? { ...pos, auto_trade_enabled: nextEnabled }
              : pos,
          ),
        };
      });
    } catch (e) {
      alert("自動売買対象フラグの更新に失敗しました: " + String(e));
    } finally {
      setTogglingSymbol(null);
    }
  };

  if (loading) return <div className="text-gray-400 p-8">読み込み中...</div>;

  const availableCash = Number(data?.available_cash || 0);
  const totalMarketValue = Number(data?.total_market_value || 0);
  const totalAssets = data?.total_assets != null ? Number(data.total_assets) : availableCash + totalMarketValue;

  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">保有ポジション</h2>
          <p className="text-gray-500 text-sm mt-1">現在保有中の建玉一覧と資金状況です。</p>
        </div>

        {data?.message && (() => {
          const m = data.message.match(/^\[(.+?)\]/);
          const s = m ? m[1] : null;
          if (!s || s.includes("DIAG")) return null;
          const color = s === "通常取引" ? "bg-green-700" : s === "プレマーケット" ? "bg-blue-700" : s === "アフターマーケット" ? "bg-purple-700" : "bg-gray-700";
          return <div className="flex items-center gap-2"><span className={`px-3 py-1 rounded-full text-xs font-bold ${color} text-white`}>{s}</span></div>;
        })()}
        <div className="flex items-center gap-2">
          <button onClick={refresh} disabled={refreshing}
            className="px-4 py-2 rounded bg-gray-700 hover:bg-gray-600 disabled:opacity-50 text-sm font-bold transition-colors">
            {refreshing ? "更新中..." : "更新"}
          </button>
          <button onClick={() => setAutoRefresh(!autoRefresh)}
            className={`px-4 py-2 rounded text-sm font-bold transition-colors ${
              autoRefresh ? "bg-green-700 hover:bg-green-600" : "bg-gray-700 hover:bg-gray-600"
            }`}>
            {autoRefresh ? "自動更新 ON" : "自動更新 OFF"}
          </button>
          {autoRefresh && (
            <label className="flex items-center gap-2 text-sm text-gray-400">
              間隔:
              <input type="number" min={1} max={300} value={intervalSec}
                onChange={e => setIntervalSec(Math.max(1, Number(e.target.value)))}
                className="w-16 px-2 py-1 rounded bg-gray-800 border border-gray-600 text-white text-center" />
              秒
            </label>
          )}
          {data?.positions.length ? (
            <button onClick={closeAll} className="px-5 py-2.5 rounded bg-red-700 hover:bg-red-600 text-sm font-bold transition-colors">
              全ポジションを決済
            </button>
          ) : null}
        </div>
      </div>

      {/* 資金サマリ */}
      <section>
        <h3 className="text-sm font-bold text-gray-400 mb-3 uppercase tracking-wide">資金状況</h3>
        <div className="grid grid-cols-3 gap-4">
          <Card label="資産総額" value={`$${totalAssets.toLocaleString()}`} color="text-white">
            <p className="text-xs text-gray-500 mt-1">現金 + 保有ポジション評価額</p>
          </Card>
          <Card label="預り金" value={`$${availableCash.toLocaleString()}`} color="text-blue-400">
            <p className="text-xs text-gray-500 mt-1">新規注文に使用できる資金</p>
          </Card>
          <Card label="時価評価額" value={`$${totalMarketValue.toLocaleString()}`} color="text-purple-400">
            <p className="text-xs text-gray-500 mt-1">保有ポジションの現在評価額</p>
          </Card>
        </div>
      </section>

      {/* ポジション一覧 */}
      <section>
        <h3 className="text-sm font-bold text-gray-400 mb-3 uppercase tracking-wide">
          建玉一覧（{data?.positions.length || 0}件）
        </h3>
        {data?.positions.length ? (
          <div className="bg-gray-900 rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-gray-400 border-b border-gray-800 text-left">
                  <th className="p-3">銘柄</th>
                  <th className="p-3">自動売買</th>
                  <th className="p-3">保有数量</th>
                  <th className="p-3">平均取得単価</th>
                  <th className="p-3">現在値</th>
                  <th className="p-3">時価評価額</th>
                  <th className="p-3">評価損益</th>
                  <th className="p-3">更新日時</th>
                </tr>
              </thead>
              <tbody>
                {data.positions.map(p => (
                  <tr key={p.id} className="border-b border-gray-800 hover:bg-gray-800/50">
                    <td className="p-3 font-bold">{p.symbol}</td>
                    <td className="p-3">
                      <button
                        onClick={() => toggleAutoTrade(p.symbol, p.auto_trade_enabled ?? true)}
                        disabled={togglingSymbol === p.symbol}
                        className={`px-3 py-1 rounded text-xs font-bold transition-colors disabled:opacity-50 ${
                          (p.auto_trade_enabled ?? true)
                            ? "bg-green-700 hover:bg-green-600 text-white"
                            : "bg-gray-700 hover:bg-gray-600 text-gray-200"
                        }`}
                      >
                        {togglingSymbol === p.symbol
                          ? "更新中..."
                          : ((p.auto_trade_enabled ?? true) ? "ON" : "OFF")}
                      </button>
                    </td>
                    <td className="p-3">{p.qty} 株</td>
                    <td className="p-3">${Number(p.avg_cost_price).toFixed(2)}</td>
                    <td className="p-3">{p.current_price ? `$${Number(p.current_price).toFixed(2)}` : "-"}</td>
                    <td className="p-3">{p.market_value ? `$${Number(p.market_value).toFixed(2)}` : "-"}</td>
                    <td className="p-3">{p.current_price ? <PnL cost={p.avg_cost_price} price={p.current_price} qty={p.qty} /> : "-"}</td>
                    <td className="p-3 text-gray-500 text-xs">{new Date(p.updated_at).toLocaleString("ja-JP")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="bg-gray-900 rounded-lg p-6 text-center text-gray-500">
            <p className="text-sm">保有ポジションはありません</p>
            <p className="text-xs mt-1">注文管理画面から新規の買い注文を発行すると、ここに表示されます。</p>
          </div>
        )}
      </section>
    </div>
  );
}

function PnL({ cost, price, qty }: { cost: string; price: string; qty: number }) {
  const pl = (Number(price) - Number(cost)) * qty;
  const pct = ((Number(price) - Number(cost)) / Number(cost)) * 100;
  const color = pl >= 0 ? "text-red-400" : "text-green-400";
  return <span className={color}>${pl.toFixed(2)} ({pct >= 0 ? "+" : ""}{pct.toFixed(2)}%)</span>;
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
