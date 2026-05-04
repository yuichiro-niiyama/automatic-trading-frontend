"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { BotStatus, BotSettings } from "@/lib/types";

export default function SettingsPage() {
  const [status, setStatus] = useState<BotStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [maxDailyLoss, setMaxDailyLoss] = useState(1000);
  const [stopLossPct, setStopLossPct] = useState(5);
  const [takeProfitPct, setTakeProfitPct] = useState(10);
  const [maxPositions, setMaxPositions] = useState(5);
  const [maxCapitalPct, setMaxCapitalPct] = useState(20);
  const [enabled, setEnabled] = useState(false);

  const refresh = () => {
    api.getBotStatus()
      .then(s => {
        setStatus(s);
        setMaxDailyLoss(Number(s.max_daily_loss));
        setStopLossPct(Number(s.stop_loss_pct || 0));
        setTakeProfitPct(Number(s.take_profit_pct || 0));
        setMaxPositions(s.max_positions);
        setMaxCapitalPct(Number(s.max_capital_per_symbol_pct || 0));
        setEnabled(s.bot_enabled);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { refresh(); }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const r = await api.updateBotSettings({
        max_daily_loss: maxDailyLoss,
        stop_loss_pct: stopLossPct,
        take_profit_pct: takeProfitPct,
        max_positions: maxPositions,
        max_capital_per_symbol_pct: maxCapitalPct,
        enabled,
      });
      alert(r.message);
      refresh();
    } catch (e) { alert("保存エラー: " + String(e)); }
    finally { setSaving(false); }
  };

  if (loading) return <div className="text-gray-400 p-8">読み込み中...</div>;

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Bot設定</h2>
        <p className="text-gray-500 text-sm mt-1">リスク上限・自動運転の設定を管理します。</p>
      </div>

      <div className="bg-gray-900 rounded-lg p-4 space-y-4">
        <h3 className="text-sm font-bold text-gray-300">リスク管理</h3>

        <label className="block text-xs text-gray-400">
          日次最大損失上限（ドル）
          <input type="number" value={maxDailyLoss} onChange={e => setMaxDailyLoss(Number(e.target.value))} min={0} step={100}
            className="mt-1 w-full bg-gray-800 rounded px-3 py-2 text-sm text-white" />
          <span className="text-gray-600">0 で無制限。この額を超える損失で新規注文がブロックされます。</span>
        </label>

        <label className="block text-xs text-gray-400">
          損切ライン（%）
          <input type="number" value={stopLossPct} onChange={e => setStopLossPct(Number(e.target.value))} min={0} step={0.1}
            className="mt-1 w-full bg-gray-800 rounded px-3 py-2 text-sm text-white" />
          <span className="text-gray-600">取得単価からの下落率で自動決済。0 で無効。</span>
        </label>

        <label className="block text-xs text-gray-400">
          利確ライン（%）
          <input type="number" value={takeProfitPct} onChange={e => setTakeProfitPct(Number(e.target.value))} min={0} step={0.1}
            className="mt-1 w-full bg-gray-800 rounded px-3 py-2 text-sm text-white" />
          <span className="text-gray-600">取得単価からの上昇率で自動決済。0 で無効。</span>
        </label>

        <label className="block text-xs text-gray-400">
          同時保有ポジション数上限
          <input type="number" value={maxPositions} onChange={e => setMaxPositions(Number(e.target.value))} min={0}
            className="mt-1 w-full bg-gray-800 rounded px-3 py-2 text-sm text-white" />
          <span className="text-gray-600">0 で無制限。</span>
        </label>

        <label className="block text-xs text-gray-400">
          1銘柄あたり資金配分上限（対総資産%）
          <input type="number" value={maxCapitalPct} onChange={e => setMaxCapitalPct(Number(e.target.value))} min={0} step={1}
            className="mt-1 w-full bg-gray-800 rounded px-3 py-2 text-sm text-white" />
          <span className="text-gray-600">0 で無制限。</span>
        </label>
      </div>

      <div className="bg-gray-900 rounded-lg p-4 space-y-3">
        <h3 className="text-sm font-bold text-gray-300">自動運転</h3>
        <label className="flex items-center gap-2 text-sm text-gray-300">
          <input type="checkbox" checked={enabled} onChange={e => setEnabled(e.target.checked)}
            className="rounded bg-gray-800" />
          Bot自動運転を有効にする
        </label>
        <p className="text-xs text-gray-500">
          有効にすると、取引ループ開始時にシグナル評価・注文が自動実行されます。無効の場合はループが起動していても何も処理されません。
        </p>
      </div>

      <button onClick={handleSave} disabled={saving}
        className="px-5 py-2.5 rounded bg-green-700 hover:bg-green-600 text-sm font-bold transition-colors disabled:opacity-50">
        {saving ? "保存中..." : "設定を保存"}
      </button>
    </div>
  );
}
