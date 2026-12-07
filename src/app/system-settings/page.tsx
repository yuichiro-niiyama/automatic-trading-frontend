"use client";

import { useCallback, useState } from "react";
import { api } from "@/lib/api";
import { DEFAULT_SYSTEM_SETTINGS } from "@/lib/defaults";
import { loadWithFallback } from "@/lib/loadWithFallback";
import { useDeferredMount } from "@/lib/staleFirst";

export default function SystemSettingsPage() {
  const [saving, setSaving] = useState(false);

  const [tradingMode, setTradingMode] = useState("paper");
  const [securityFirm, setSecurityFirm] = useState("");
  const [market, setMarket] = useState("");
  const [currency, setCurrency] = useState("");
  const [orderNormal, setOrderNormal] = useState(true);
  const [orderMarket, setOrderMarket] = useState(true);

  const refresh = useCallback(async () => {
    const { data: s, fromFallback } = await loadWithFallback(
        api.getSystemSettings(),
        DEFAULT_SYSTEM_SETTINGS,
        "system/settings",
      );
      if (!fromFallback) {
        setTradingMode(s.trading_mode || "paper");
        setSecurityFirm(s.security_firm || "");
        setMarket(s.market || "");
        setCurrency(s.currency || "");
        const types = (s.allowed_order_types || "").split(",").map((t: string) => t.trim());
        setOrderNormal(types.includes("NORMAL"));
        setOrderMarket(types.includes("MARKET"));
      }
  }, []);

  useDeferredMount(() => {
    void refresh();
  });

  const handleSave = async () => {
    setSaving(true);
    try {
      const orderTypes: string[] = [];
      if (orderNormal) orderTypes.push("NORMAL");
      if (orderMarket) orderTypes.push("MARKET");
      const allowedOrderTypes = orderTypes.join(",");

      const payload: Parameters<typeof api.updateSystemSettings>[0] = {
        trading_mode: tradingMode,
        security_firm: securityFirm || undefined,
        market: market || undefined,
        currency: currency || undefined,
        allowed_order_types: allowedOrderTypes || undefined,
      };

      if (tradingMode === "live") {
        const ok = confirm(
          "【実取引モード】\n\n" +
          "live モードでは実際の証券口座に注文が送信されます。\n" +
          "本当に切り替えますか？"
        );
        if (!ok) return;
        payload.confirmed = true;
      }

      const r = await api.updateSystemSettings(payload);
      alert(r.message || "システム設定を保存しました");
      refresh();
    } catch (e) { alert("保存エラー: " + String(e)); }
    finally { setSaving(false); }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold">システム設定</h2>
        <p className="text-gray-500 text-sm mt-1">証券会社・市場・通貨などの接続設定です。変更は次回の取引ループ起動時から反映されます。</p>
      </div>

      <div className="bg-gray-900 rounded-lg p-4 space-y-4">
        <h3 className="text-sm font-bold text-gray-300">接続設定</h3>

        <label className="block text-xs text-gray-400">
          取引モード
          <select value={tradingMode} onChange={e => setTradingMode(e.target.value)}
            className="mt-1 w-full bg-gray-800 rounded px-3 py-2 text-sm text-white">
            <option value="paper">paper（シミュレーション）</option>
            <option value="live">live（実取引）</option>
          </select>
          <span className="text-gray-600">実取引は live を選択。安全確認のため、切替にはダッシュボードでの確認操作が必要です。</span>
        </label>

        <label className="block text-xs text-gray-400">
          証券会社
          <select value={securityFirm} onChange={e => setSecurityFirm(e.target.value)}
            className="mt-1 w-full bg-gray-800 rounded px-3 py-2 text-sm text-white">
            <option value="">環境変数に従う（デフォルト）</option>
            <option value="FUTUINC">FUTUINC（米国株・香港株）</option>
            <option value="FUTUJP">FUTUJP（日本株）</option>
          </select>
          <span className="text-gray-600">接続先の証券会社を選択します。空欄の場合は環境変数にフォールバック。</span>
        </label>

        <label className="block text-xs text-gray-400">
          取引市場
          <select value={market} onChange={e => setMarket(e.target.value)}
            className="mt-1 w-full bg-gray-800 rounded px-3 py-2 text-sm text-white">
            <option value="">環境変数に従う（デフォルト）</option>
            <option value="US">US（米国市場）</option>
            <option value="JP">JP（日本市場）</option>
          </select>
          <span className="text-gray-600">取引する市場を選択します。</span>
        </label>

        <label className="block text-xs text-gray-400">
          通貨
          <select value={currency} onChange={e => setCurrency(e.target.value)}
            className="mt-1 w-full bg-gray-800 rounded px-3 py-2 text-sm text-white">
            <option value="">証券会社から自動判定（デフォルト）</option>
            <option value="USD">USD（米ドル）</option>
            <option value="JPY">JPY（日本円）</option>
          </select>
          <span className="text-gray-600">表示および決済に使用する通貨。</span>
        </label>

        <div className="text-xs text-gray-400">
          <span className="block mb-2">許可注文種別</span>
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm text-gray-300">
              <input type="checkbox" checked={orderNormal} onChange={e => setOrderNormal(e.target.checked)}
                className="rounded bg-gray-800" />
              NORMAL（通常注文）
            </label>
            <label className="flex items-center gap-2 text-sm text-gray-300">
              <input type="checkbox" checked={orderMarket} onChange={e => setOrderMarket(e.target.checked)}
                className="rounded bg-gray-800" />
              MARKET（成行注文）
            </label>
          </div>
          <span className="text-gray-600 mt-1 block">少なくとも1つは選択してください。空欄の場合は環境変数にフォールバック。</span>
        </div>
      </div>

      <button onClick={handleSave} disabled={saving}
        className="px-5 py-2.5 rounded bg-green-700 hover:bg-green-600 text-sm font-bold transition-colors disabled:opacity-50">
        {saving ? "保存中..." : "設定を保存"}
      </button>
    </div>
  );
}
