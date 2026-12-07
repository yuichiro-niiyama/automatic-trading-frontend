"use client";

import { useCallback, useState } from "react";
import { api } from "@/lib/api";
import { loadWithFallback } from "@/lib/loadWithFallback";
import { applyIfLive, useDeferredMount } from "@/lib/staleFirst";
import type { AuditLog } from "@/lib/types";

const EVENT_TYPES: { key: string; label: string; desc: string }[] = [
  { key: "", label: "すべて", desc: "全イベントを表示" },
  { key: "ORDER_CREATED", label: "注文作成", desc: "新規注文の受付" },
  { key: "ORDER_FILLED", label: "注文約定", desc: "注文が完全に約定" },
  { key: "ORDER_PARTIAL", label: "部分約定", desc: "注文が一部約定" },
  { key: "ORDER_CANCELED", label: "注文取消", desc: "ユーザーによる取消" },
  { key: "ORDER_REJECTED", label: "注文拒否", desc: "バリデーション等で拒否" },
  { key: "EMERGENCY_STOP_ACTIVATED", label: "緊急停止ON", desc: "緊急停止の有効化" },
  { key: "EMERGENCY_STOP_DEACTIVATED", label: "緊急停止OFF", desc: "緊急停止の解除" },
  { key: "STOP_LOSS_TRIGGERED", label: "損切発動", desc: "損切ライン到達" },
  { key: "TAKE_PROFIT_TRIGGERED", label: "利確発動", desc: "利確ライン到達" },
  { key: "MODE_CHANGE", label: "モード切替", desc: "取引モードの変更" },
  { key: "POSITION_CLOSED", label: "ポジション決済", desc: "手仕舞い等による決済" },
];

export default function AuditPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [filter, setFilter] = useState("");

  const refresh = useCallback(async (eventType?: string) => {
    setFilter(eventType || "");
    const { data, fromFallback } = await loadWithFallback(
      api.getAuditLogs(eventType || undefined, 300),
      [],
      "audit-logs",
    );
    applyIfLive(fromFallback, data, setLogs);
  }, []);

  useDeferredMount(() => {
    void refresh();
  });

  return (
    <div className="max-w-6xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold">監査ログ</h2>
        <p className="text-gray-500 text-sm mt-1">
          全発注・取消・決済操作の不変ログです。すべての操作が記録され、変更・削除はできません。
          操作の追跡やトラブルシューティングに使用します。
        </p>
      </div>

      {/* フィルタ */}
      <section>
        <h3 className="text-sm font-bold text-gray-400 mb-3 uppercase tracking-wide">イベント種別でフィルタ</h3>
        <div className="flex gap-2 flex-wrap">
          {EVENT_TYPES.map(t => (
            <button key={t.key} onClick={() => refresh(t.key || undefined)}
              className={`px-3 py-2 rounded text-xs font-bold transition-colors ${
                filter === t.key
                  ? "bg-blue-700 text-white"
                  : "bg-gray-800 hover:bg-gray-700 text-gray-400"
              }`}
              title={t.desc}>
              {t.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-gray-500 mt-2">
          {filter
            ? `${EVENT_TYPES.find(t => t.key === filter)?.desc} のログを表示中（${logs.length}件）`
            : `全イベントを表示中（${logs.length}件）`}
        </p>
      </section>

      {/* ログ一覧 */}
      <section>
        <h3 className="text-sm font-bold text-gray-400 mb-3 uppercase tracking-wide">ログ一覧</h3>
        <div className="bg-gray-900 rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-gray-400 border-b border-gray-800 text-left">
                <th className="p-3 whitespace-nowrap">日時</th>
                <th className="p-3">イベント</th>
                <th className="p-3">対象</th>
                <th className="p-3">詳細</th>
              </tr>
            </thead>
            <tbody>
              {logs.map(l => (
                <tr key={l.id} className="border-b border-gray-800 hover:bg-gray-800/50">
                  <td className="p-3 text-gray-500 text-xs whitespace-nowrap">
                    {new Date(l.created_at).toLocaleString("ja-JP")}
                  </td>
                  <td className="p-3">
                    <EventBadge type={l.event_type} />
                  </td>
                  <td className="p-3 text-gray-400 text-xs">
                    {l.entity_type && <span className="text-gray-500">{l.entity_type}: </span>}
                    {l.entity_id ? l.entity_id.slice(0, 12) + "..." : "-"}
                  </td>
                  <td className="p-3 text-xs text-gray-400 max-w-sm">
                    <AuditDetails details={l.details} />
                  </td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr><td colSpan={4} className="p-6 text-gray-500 text-center">
                  該当するログはありません。操作を行うとここに表示されます。
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function EventBadge({ type }: { type: string }) {
  const colors: Record<string, string> = {
    ORDER_CREATED: "bg-blue-900 text-blue-200",
    ORDER_FILLED: "bg-green-900 text-green-200",
    ORDER_PARTIAL: "bg-yellow-900 text-yellow-200",
    ORDER_CANCELED: "bg-gray-700 text-gray-300",
    ORDER_REJECTED: "bg-red-900 text-red-200",
    EMERGENCY_STOP_ACTIVATED: "bg-red-800 text-red-200",
    EMERGENCY_STOP_DEACTIVATED: "bg-green-800 text-green-200",
    STOP_LOSS_TRIGGERED: "bg-orange-900 text-orange-200",
    TAKE_PROFIT_TRIGGERED: "bg-green-900 text-green-200",
    MODE_CHANGE: "bg-purple-900 text-purple-200",
    POSITION_CLOSED: "bg-gray-600 text-gray-200",
  };
  const label = EVENT_TYPES.find(t => t.key === type)?.label || type;
  return <span className={`px-2 py-0.5 rounded text-xs font-bold ${colors[type] || "bg-gray-800"}`}>{label}</span>;
}

function AuditDetails({ details }: { details: Record<string, unknown> | null }) {
  if (!details || Object.keys(details).length === 0) return <span className="text-gray-600">-</span>;
  return (
    <div className="space-y-0.5">
      {Object.entries(details).map(([k, v]) => (
        <div key={k} className="flex gap-1.5">
          <span className="text-gray-500 shrink-0">{formatDetailKey(k)}:</span>
          <span className="text-gray-300 break-all">{formatDetailValue(v)}</span>
        </div>
      ))}
    </div>
  );
}

const DETAIL_KEY_LABELS: Record<string, string> = {
  symbol: "銘柄", side: "売買", qty: "数量", price: "価格",
  order_type: "注文種別", limit_price: "指値", status: "状態",
  message: "メッセージ", strategy_name: "戦略名", order_id: "注文ID",
  position_id: "ポジションID", reason: "理由", mode: "モード",
  filled_qty: "約定数量", filled_price: "約定価格",
  stop_loss_pct: "損切%", take_profit_pct: "利確%",
  max_daily_loss: "日次損失上限", max_positions: "最大ポジション数",
  emergency_stop: "緊急停止", bot_enabled: "自動運転",
  long_enabled: "ロング許可", short_enabled: "ショート許可",
};

function formatDetailKey(key: string): string {
  return DETAIL_KEY_LABELS[key] || key;
}

function formatDetailValue(value: unknown): string {
  if (value === null || value === undefined) return "-";
  if (typeof value === "boolean") return value ? "有効" : "無効";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}
