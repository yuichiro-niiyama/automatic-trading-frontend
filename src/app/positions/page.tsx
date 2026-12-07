"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import NumericInput from "@/components/NumericInput";
import BrokerConnectionBanner from "@/components/BrokerConnectionBanner";
import { currencySymbol, formatMoney2 } from "@/lib/currency";
import { DEFAULT_BOT_STATUS, EMPTY_POSITION_SUMMARY } from "@/lib/defaults";
import { loadWithFallback } from "@/lib/loadWithFallback";
import { applyIfLive, useDeferredMount } from "@/lib/staleFirst";
import type { PositionSummary } from "@/lib/types";

export default function PositionsPage() {
  const [data, setData] = useState<PositionSummary>(EMPTY_POSITION_SUMMARY);
  const [brokerDegraded, setBrokerDegraded] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [intervalSec, setIntervalSec] = useState(10);
  const [currency, setCurrency] = useState("USD");
  const [togglingSymbol, setTogglingSymbol] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [pos, status] = await Promise.all([
        loadWithFallback(api.getPositions(), EMPTY_POSITION_SUMMARY, "trading/positions"),
        loadWithFallback(api.getBotStatus(), DEFAULT_BOT_STATUS, "bot/status"),
        api.syncPositions().catch(e => {
          console.warn("syncPositions skipped", e);
        }),
      ]);
      applyIfLive(pos.fromFallback, pos.data, setData);
      if (!status.fromFallback) setCurrency(status.data.currency || "USD");
      setBrokerDegraded(pos.fromFallback || status.fromFallback);
    } catch (e) {
      console.error(e);
    }
  }, []);

  useDeferredMount(() => {
    void refresh();
  });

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

  const toggleAutoTrade = async (symbol: string, enabled: boolean) => {
    setTogglingSymbol(symbol);
    try {
      await api.setPositionAutoTrade(symbol, enabled);
      setData(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          positions: prev.positions.map(p =>
            p.symbol === symbol ? { ...p, auto_trade_enabled: enabled } : p,
          ),
        };
      });
    } catch (e) {
      alert("自動売買フラグの更新に失敗しました: " + String(e));
    } finally {
      setTogglingSymbol(null);
    }
  };

  const availableCash = Number(data?.available_cash || 0);
  const totalMarketValue = Number(data?.total_market_value || 0);
  const accountMarketVal = data?.account_market_val != null ? Number(data.account_market_val) : null;
  const totalAssets = data?.total_assets != null ? Number(data.total_assets) : availableCash + totalMarketValue;

  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">保有ポジション</h2>
          <p className="text-gray-500 text-sm mt-1">現在保有中の建玉一覧と資金状況です。自動売買 OFF の銘柄はループから除外されます。</p>
        </div>

        <BrokerConnectionBanner show={brokerDegraded} />

        {data.message && (() => {
          const m = data.message.match(/^\[(.+?)\]/);
          const s = m ? m[1] : null;
          if (!s || s.includes("DIAG")) return null;
          const color = s === "通常取引" ? "bg-green-700" : s === "プレマーケット" ? "bg-blue-700" : s === "アフターマーケット" ? "bg-purple-700" : "bg-gray-700";
          return <div className="flex items-center gap-2"><span className={`px-3 py-1 rounded-full text-xs font-bold ${color} text-white`}>{s}</span></div>;
        })()}
        <div className="flex items-center gap-2">
          <button onClick={refresh}
            className="px-4 py-2 rounded bg-gray-700 hover:bg-gray-600 text-sm font-bold transition-colors">
            更新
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
              <NumericInput
                value={intervalSec}
                onChange={v => setIntervalSec(Math.max(1, v))}
                integer
                className="w-16 px-2 py-1 rounded bg-gray-800 border border-gray-600 text-white text-center"
              />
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
          <Card label="資産総額" value={`${currencySymbol(currency)}${formatMoney2(totalAssets)}`} color="text-white">
            <p className="text-xs text-gray-500 mt-1">現金 + 保有ポジション評価額</p>
          </Card>
          <Card label="預り金" value={`${currencySymbol(currency)}${formatMoney2(availableCash)}`} color="text-blue-400">
            <p className="text-xs text-gray-500 mt-1">新規注文に使用できる資金</p>
          </Card>
          <Card
            label="時価評価額"
            value={
              accountMarketVal != null
                ? `${currencySymbol(currency)}${formatMoney2(accountMarketVal)}`
                : `$${totalMarketValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
            }
            color="text-purple-400"
          >
            <p className="text-xs text-gray-500 mt-1">
              {accountMarketVal != null ? "moomoo口座の評価額" : "米国株ポジション合計（USD）"}
            </p>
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
                  <th className="p-3">保有数量</th>
                  <th className="p-3">平均取得単価</th>
                  <th className="p-3">現在値</th>
                  <th className="p-3">時価評価額</th>
                  <th className="p-3">評価損益</th>
                  <th className="p-3">自動売買</th>
                  <th className="p-3">更新日時</th>
                </tr>
              </thead>
              <tbody>
                {data.positions.map(p => (
                  <tr key={p.id} className="border-b border-gray-800 hover:bg-gray-800/50">
                    <td className="p-3 font-bold">{p.symbol}</td>
                    <td className="p-3">{p.qty} 株</td>
                    <td className="p-3">${Number(p.avg_cost_price).toFixed(2)}</td>
                    <td className="p-3">{p.current_price ? `$${Number(p.current_price).toFixed(2)}` : "-"}</td>
                    <td className="p-3">{p.market_value ? `$${Number(p.market_value).toFixed(2)}` : "-"}</td>
                    <td className="p-3">{p.current_price ? <PnL cost={p.avg_cost_price} price={p.current_price} qty={p.qty} /> : "-"}</td>
                    <td className="p-3">
                      <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={p.auto_trade_enabled !== false}
                          disabled={togglingSymbol === p.symbol}
                          onChange={e => toggleAutoTrade(p.symbol, e.target.checked)}
                          className="rounded border-gray-600"
                        />
                        <span className={p.auto_trade_enabled !== false ? "text-green-400" : "text-gray-500"}>
                          {p.auto_trade_enabled !== false ? "ON" : "OFF"}
                        </span>
                      </label>
                    </td>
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
