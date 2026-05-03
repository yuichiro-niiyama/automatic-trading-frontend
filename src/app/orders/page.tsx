"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { PaperOrder } from "@/lib/types";

const DEFAULT_SYMBOLS = ["US.AAPL", "US.TSLA", "US.NVDA", "US.MSFT", "US.AMD"];

export default function OrdersPage() {
  const [orders, setOrders] = useState<PaperOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    symbol: "US.AAPL", side: "BUY", qty: 10, order_type: "MARKET",
    limit_price: "", strategy_name: "", idempotency_key: "",
  });
  const [placing, setPlacing] = useState(false);

  const refresh = () => api.getOrders().then(setOrders).catch(console.error);
  useEffect(() => { refresh().finally(() => setLoading(false)); }, []);

  const placeOrder = async () => {
    if (!form.symbol) { alert("銘柄コードを入力してください。"); return; }
    if (form.qty <= 0) { alert("数量は1以上を指定してください。"); return; }
    if (form.order_type === "LIMIT" && !form.limit_price) { alert("指値注文の場合は指値価格を入力してください。"); return; }

    setPlacing(true);
    try {
      const body: Record<string, unknown> = {
        symbol: form.symbol.toUpperCase(),
        side: form.side,
        qty: form.qty,
        order_type: form.order_type,
        strategy_name: form.strategy_name || undefined,
        idempotency_key: form.idempotency_key || undefined,
      };
      if (form.limit_price) body.limit_price = Number(form.limit_price);

      const r = await api.placeOrder(body as Parameters<typeof api.placeOrder>[0]);

      if (r.status === "CONFIRMATION_REQUIRED") {
        const ok = confirm(`【確認】${r.symbol} ${r.side} ${r.qty}株 を発注します。よろしいですか？`);
        if (ok) {
          body.confirmed = true;
          const r2 = await api.placeOrder(body as Parameters<typeof api.placeOrder>[0]);
          alert(`発注結果: ${r2.status}\n${r2.message || ""}`);
        }
      } else {
        alert(`発注結果: ${r.status}\n${r.message || ""}`);
      }
      refresh();
    } catch (e) { alert("発注エラー: " + String(e)); }
    setPlacing(false);
  };

  const cancelOrder = async (id: string, symbol: string) => {
    if (!confirm(`${symbol} の注文をキャンセルしますか？`)) return;
    try { await api.cancelOrder(id); refresh(); } catch (e) { alert(String(e)); }
  };

  const evaluate = async () => {
    try {
      const r = await api.evaluatePendingOrders();
      alert(`未決済注文の同期完了: ${r.length}件`);
      refresh();
    } catch (e) { alert(String(e)); }
  };

  if (loading) return <div className="text-gray-400 p-8">読み込み中...</div>;

  const pendingCount = orders.filter(o => o.status === "PENDING" || o.status === "PARTIAL").length;

  return (
    <div className="max-w-6xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold">注文管理</h2>
        <p className="text-gray-500 text-sm mt-1">新規注文の発行、注文履歴の確認、未決済注文のキャンセルが行えます。</p>
      </div>

      {/* 発注フォーム */}
      <section className="bg-gray-900 rounded-lg p-5 space-y-4">
        <h3 className="font-bold">新規注文の発行</h3>
        <p className="text-xs text-gray-500 -mt-2">moomooデモ環境（PAPERモード）または実口座（LIVEモード）に注文が送信されます。</p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="text-xs text-gray-400 mb-1 block">銘柄コード <span className="text-red-400">*</span></label>
            <input className="w-full bg-gray-800 rounded p-2.5 text-sm" placeholder="例: US.AAPL" value={form.symbol}
              onChange={e => setForm({ ...form, symbol: e.target.value })} />
            <div className="flex gap-1 mt-1 flex-wrap">
              {DEFAULT_SYMBOLS.map(s => (
                <button key={s} onClick={() => setForm({ ...form, symbol: s })}
                  className={`text-[10px] px-2 py-0.5 rounded ${form.symbol === s ? "bg-blue-700 text-white" : "bg-gray-800 text-gray-400 hover:bg-gray-700"}`}>
                  {s}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="text-xs text-gray-400 mb-1 block">売買方向 <span className="text-red-400">*</span></label>
            <select className="w-full bg-gray-800 rounded p-2.5 text-sm" value={form.side}
              onChange={e => setForm({ ...form, side: e.target.value })}>
              <option value="BUY">BUY（買い）</option>
              <option value="SELL">SELL（売り）</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-400 mb-1 block">注文種別</label>
            <select className="w-full bg-gray-800 rounded p-2.5 text-sm" value={form.order_type}
              onChange={e => setForm({ ...form, order_type: e.target.value })}>
              <option value="MARKET">MARKET（成行）</option>
              <option value="LIMIT">LIMIT（指値）</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-400 mb-1 block">数量（株） <span className="text-red-400">*</span></label>
            <input className="w-full bg-gray-800 rounded p-2.5 text-sm" type="number" min="1" value={form.qty}
              onChange={e => setForm({ ...form, qty: Number(e.target.value) })} />
          </div>
          {form.order_type === "LIMIT" && (
            <div>
              <label className="text-xs text-gray-400 mb-1 block">指値価格 ($) <span className="text-red-400">*</span></label>
              <input className="w-full bg-gray-800 rounded p-2.5 text-sm" type="number" step="0.01" placeholder="例: 250.00"
                value={form.limit_price} onChange={e => setForm({ ...form, limit_price: e.target.value })} />
            </div>
          )}
          <div>
            <label className="text-xs text-gray-400 mb-1 block">戦略名（任意）</label>
            <input className="w-full bg-gray-800 rounded p-2.5 text-sm" placeholder="損益分析に利用されます"
              value={form.strategy_name} onChange={e => setForm({ ...form, strategy_name: e.target.value })} />
          </div>
          <div>
            <label className="text-xs text-gray-400 mb-1 block">冪等キー（任意）</label>
            <input className="w-full bg-gray-800 rounded p-2.5 text-sm" placeholder="重複発注防止用"
              value={form.idempotency_key} onChange={e => setForm({ ...form, idempotency_key: e.target.value })} />
          </div>
        </div>

        <button onClick={placeOrder} disabled={placing}
          className="px-6 py-2.5 rounded bg-blue-700 hover:bg-blue-600 disabled:opacity-50 text-sm font-bold transition-colors">
          {placing ? "発注中..." : "注文を発行する"}
        </button>
      </section>

      {/* 注文一覧 */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="font-bold">注文履歴</h3>
            <p className="text-xs text-gray-500 mt-0.5">
              全{orders.length}件
              {pendingCount > 0 && <span className="text-yellow-400 ml-2">（未決済: {pendingCount}件）</span>}
            </p>
          </div>
          <button onClick={evaluate} className="px-4 py-2 rounded bg-gray-700 hover:bg-gray-600 text-sm transition-colors">
            moomooと同期する
          </button>
        </div>

        <div className="bg-gray-900 rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-gray-400 border-b border-gray-800 text-left">
                <th className="p-3">日時</th>
                <th className="p-3">銘柄</th>
                <th className="p-3">売買</th>
                <th className="p-3">種別</th>
                <th className="p-3">数量</th>
                <th className="p-3">約定価格</th>
                <th className="p-3">状態</th>
                <th className="p-3">戦略</th>
                <th className="p-3">操作</th>
              </tr>
            </thead>
            <tbody>
              {orders.map(o => (
                <tr key={o.id} className="border-b border-gray-800 hover:bg-gray-800/50">
                  <td className="p-3 text-gray-500 text-xs whitespace-nowrap">
                    {new Date(o.created_at).toLocaleString("ja-JP")}
                  </td>
                  <td className="p-3 font-bold">{o.symbol}</td>
                  <td className={`p-3 font-bold ${o.side === "BUY" ? "text-green-400" : "text-red-400"}`}>
                    {o.side === "BUY" ? "買い" : "売り"}
                  </td>
                  <td className="p-3 text-gray-400 text-xs">{o.order_type}</td>
                  <td className="p-3">
                    {o.filled_qty > 0 ? (
                      <span>{o.filled_qty}<span className="text-gray-500">/{o.qty}</span></span>
                    ) : o.qty}
                    <span className="text-gray-500 text-xs ml-1">株</span>
                  </td>
                  <td className="p-3">
                    {o.filled_price ? <span>${Number(o.filled_price).toFixed(2)}</span> : <span className="text-gray-500">-</span>}
                  </td>
                  <td className="p-3"><StatusBadge status={o.status} /></td>
                  <td className="p-3 text-gray-500 text-xs">{o.strategy_name || "-"}</td>
                  <td className="p-3">
                    {(o.status === "PENDING" || o.status === "PARTIAL") && (
                      <button onClick={() => cancelOrder(o.id, o.symbol)}
                        className="text-red-400 hover:text-red-300 text-xs font-bold">
                        取消
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr><td colSpan={9} className="p-6 text-gray-500 text-center">
                  注文履歴はまだありません。上のフォームから注文を発行してください。
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; color: string }> = {
    FILLED: { label: "約定済", color: "bg-green-900 text-green-200" },
    PARTIAL: { label: "部分約定", color: "bg-yellow-900 text-yellow-200" },
    PENDING: { label: "未決済", color: "bg-blue-900 text-blue-200" },
    CANCELED: { label: "取消済", color: "bg-gray-700 text-gray-300" },
    REJECTED: { label: "拒否", color: "bg-red-900 text-red-200" },
    CONFIRMATION_REQUIRED: { label: "確認待ち", color: "bg-orange-900 text-orange-200" },
  };
  const m = map[status] || { label: status, color: "bg-gray-700" };
  return <span className={`px-2 py-0.5 rounded text-xs font-bold ${m.color}`}>{m.label}</span>;
}
