"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import NumericInput from "@/components/NumericInput";
import type { PaperOrder } from "@/lib/types";
import SymbolSelector from "@/components/SymbolSelector";

type Tab = "pending" | "history";

export default function OrdersPage() {
  const [orders, setOrders] = useState<PaperOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>("pending");
  const [form, setForm] = useState({
    symbol: "US.AAPL", side: "BUY", qty: 10, order_type: "MARKET",
    limit_price: 0,
  });
  const [placing, setPlacing] = useState(false);

  const refresh = () => api.getOrders().then(setOrders).catch(console.error);
  useEffect(() => { refresh().finally(() => setLoading(false)); }, []);

  const placeOrder = async () => {
    if (!form.symbol) { alert("銘柄コードを入力してください。"); return; }
    if (form.qty <= 0) { alert("数量は0より大きい値を指定してください。"); return; }
    if (form.order_type === "LIMIT" && form.limit_price <= 0) { alert("指値注文の場合は指値価格を入力してください。"); return; }

    setPlacing(true);
    try {
      const body: Record<string, unknown> = {
        symbol: form.symbol.toUpperCase(),
        side: form.side,
        qty: form.qty,
        order_type: form.order_type,
      };
      if (form.order_type === "LIMIT") body.limit_price = form.limit_price;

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

  const cancelOrder = async (brokerOrderId: string, symbol: string) => {
    if (!confirm(`${symbol} の注文をキャンセルしますか？`)) return;
    try { await api.cancelOrder(brokerOrderId); refresh(); } catch (e) { alert(String(e)); }
  };

  if (loading) return <div className="text-gray-400 p-8">読み込み中...</div>;

  const pendingOrders = orders.filter(o => o.status === "PENDING" || o.status === "PARTIAL");
  const historyOrders = orders.filter(o => o.status === "FILLED" || o.status === "CANCELED" || o.status === "REJECTED");
  const columns = tab === "pending"
    ? ["注文日時 JST (ET)", "銘柄", "売買", "種別", "数量", "約定価格", "セッション", "状態", "操作"]
    : ["更新日時 JST (ET)", "銘柄", "売買", "種別", "数量", "約定価格", "セッション", "状態", "操作"];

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
            <SymbolSelector value={form.symbol} onChange={s => setForm({ ...form, symbol: s })} required />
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
            <NumericInput
              value={form.qty}
              onChange={qty => setForm({ ...form, qty })}
              className="w-full bg-gray-800 rounded p-2.5 text-sm"
            />
          </div>
          {form.order_type === "LIMIT" && (
            <div>
              <label className="text-xs text-gray-400 mb-1 block">指値価格 ($) <span className="text-red-400">*</span></label>
              <NumericInput
                value={form.limit_price}
                onChange={limit_price => setForm({ ...form, limit_price })}
                placeholder="例: 250.00"
                className="w-full bg-gray-800 rounded p-2.5 text-sm"
              />
            </div>
          )}
        </div>

        <button onClick={placeOrder} disabled={placing}
          className="px-6 py-2.5 rounded bg-blue-700 hover:bg-blue-600 disabled:opacity-50 text-sm font-bold transition-colors">
          {placing ? "発注中..." : "注文を発行する"}
        </button>
      </section>

      {/* タブ切替 + 注文一覧 */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <div className="flex gap-1 bg-gray-800 rounded-lg p-1">
            <button
              onClick={() => setTab("pending")}
              className={`px-4 py-1.5 rounded text-sm font-bold transition-colors ${
                tab === "pending" ? "bg-blue-700 text-white" : "text-gray-400 hover:text-white"
              }`}
            >
              未決済 ({pendingOrders.length})
            </button>
            <button
              onClick={() => setTab("history")}
              className={`px-4 py-1.5 rounded text-sm font-bold transition-colors ${
                tab === "history" ? "bg-blue-700 text-white" : "text-gray-400 hover:text-white"
              }`}
            >
              約定済/取消済 ({historyOrders.length})
            </button>
          </div>
          <button onClick={refresh} className="px-4 py-2 rounded bg-gray-700 hover:bg-gray-600 text-sm transition-colors">
            更新
          </button>
        </div>

        <OrderTable
          orders={tab === "pending" ? pendingOrders : historyOrders}
          columns={columns}
          showCancel={tab === "pending"}
          timeField={tab === "pending" ? "created_at" : "updated_at"}
          onCancel={cancelOrder}
        />
      </section>
    </div>
  );
}

function OrderTable({
  orders,
  columns,
  showCancel,
  timeField,
  onCancel,
}: {
  orders: PaperOrder[];
  columns: string[];
  showCancel: boolean;
  timeField: "created_at" | "updated_at";
  onCancel: (brokerOrderId: string, symbol: string) => void;
}) {
  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-gray-400 border-b border-gray-800 text-left">
            {columns.map(col => (
              <th key={col} className="p-3">{col}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {orders.map(o => (
            <tr key={o.broker_order_id || `${o.symbol}-${o.created_at}`} className="border-b border-gray-800 hover:bg-gray-800/50">
              <td className="p-3 text-gray-500 text-xs whitespace-nowrap">
                {formatOrderTime(o[timeField] ?? o.created_at)}
              </td>
              <td className="p-3 font-bold">{o.symbol}</td>
              <td className={`p-3 font-bold ${o.side === "BUY" ? "text-red-400" : "text-green-400"}`}>
                {o.side === "BUY" ? "買い" : "売り"}
              </td>
              <td className="p-3 text-gray-400 text-xs">{o.order_type}</td>
              <td className="p-3">
                {o.filled_qty > 0 ? (
                  <span>{formatQty(o.filled_qty)}<span className="text-gray-500">/{formatQty(o.qty)}</span></span>
                ) : formatQty(o.qty)}
                <span className="text-gray-500 text-xs ml-1">株</span>
              </td>
              <td className="p-3">
                {o.filled_price ? <span>${Number(o.filled_price).toFixed(2)}</span> : <span className="text-gray-500">-</span>}
              </td>
              <td className="p-3 text-xs">{extractSession(o.message)}</td>
              <td className="p-3"><StatusBadge status={o.status} /></td>
              <td className="p-3">
                {showCancel && o.broker_order_id && (
                  <button onClick={() => onCancel(o.broker_order_id!, o.symbol)}
                    className="text-red-400 hover:text-red-300 text-xs font-bold">
                    取消
                  </button>
                )}
              </td>
            </tr>
          ))}
          {orders.length === 0 && (
            <tr><td colSpan={columns.length} className="p-6 text-gray-500 text-center">
              {showCancel ? "未決済の注文はありません。" : "約定済みの注文はありません。"}
            </td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

function formatOrderTime(isoString: string | null): string {
  if (!isoString) return "-";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "-";
  const jst = formatInTimeZone(date, "Asia/Tokyo");
  const et = formatInTimeZone(date, "America/New_York");
  return `${jst} (${et})`;
}

function formatInTimeZone(date: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const pick = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "";
  return `${pick("year")}/${pick("month")}/${pick("day")} ${pick("hour")}:${pick("minute")}:${pick("second")}`;
}

function formatQty(qty: number): string {
  const s = Number(qty.toFixed(4)).toString();
  return s;
}

function extractSession(msg: string | null) {
  if (!msg) return "-";
  const m = msg.match(/\[(.*?)\]/);
  return m ? m[1] : "-";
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
