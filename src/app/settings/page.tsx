"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { BotStatus, BotSettings } from "@/lib/types";

export default function SettingsPage() {
  const [status, setStatus] = useState<BotStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [maxDailyLoss, setMaxDailyLoss] = useState(0);
  const [stopLossPct, setStopLossPct] = useState(0);
  const [takeProfitPct, setTakeProfitPct] = useState(0);
  const [stopLossPctShort, setStopLossPctShort] = useState(0);
  const [takeProfitPctShort, setTakeProfitPctShort] = useState(0);
  const [maxPositions, setMaxPositions] = useState(0);
  const [maxCapitalPct, setMaxCapitalPct] = useState(0);
  const [enabled, setEnabled] = useState(false);
  const [longEnabled, setLongEnabled] = useState(true);
  const [shortEnabled, setShortEnabled] = useState(true);
  const [autoStartEnabled, setAutoStartEnabled] = useState(false);
  const [autoStartTime, setAutoStartTime] = useState("23:30");
  const [autoEndTime, setAutoEndTime] = useState("06:00");
  const [autoCloseBeforeEnd, setAutoCloseBeforeEnd] = useState(true);
  const [autoCloseMinutes, setAutoCloseMinutes] = useState(0);
  const [baseCapital, setBaseCapital] = useState(0);

  // System settings
  const [tradingMode, setTradingMode] = useState("paper");
  const [securityFirm, setSecurityFirm] = useState("");
  const [market, setMarket] = useState("");
  const [currency, setCurrency] = useState("");
  const [allowedOrderTypes, setAllowedOrderTypes] = useState("");
  const [savingSystem, setSavingSystem] = useState(false);

  const refresh = () => {
    api.getBotStatus()
      .then(s => {
        setStatus(s);
        setMaxDailyLoss(Number(s.max_daily_loss));
        setStopLossPct(Number(s.stop_loss_pct || 0));
        setTakeProfitPct(Number(s.take_profit_pct || 0));
        setStopLossPctShort(Number(s.stop_loss_pct_short || 0));
        setTakeProfitPctShort(Number(s.take_profit_pct_short || 0));
        setMaxPositions(s.max_positions);
        setMaxCapitalPct(Number(s.max_capital_per_symbol_pct || 0));
        setEnabled(s.bot_enabled);
        setLongEnabled(s.long_enabled);
        setShortEnabled(s.short_enabled);
        setAutoStartEnabled(s.auto_start_enabled);
        setAutoStartTime(s.auto_start_time || "23:30");
        setAutoEndTime(s.auto_end_time || "06:00");
        setAutoCloseBeforeEnd(s.auto_close_before_end);
        setAutoCloseMinutes(s.auto_close_minutes);
        setBaseCapital(Number(s.base_capital) || 0);
      })
      .catch(console.error)
      .finally(() => setLoading(false));

    api.getSystemSettings()
      .then(s => {
        setTradingMode(s.trading_mode);
        setSecurityFirm(s.security_firm || "");
        setMarket(s.market || "");
        setCurrency(s.currency || "");
        setAllowedOrderTypes(s.allowed_order_types || "");
      })
      .catch(console.error);
  };

  useEffect(() => { refresh(); }, []);

  const handleSaveSystem = async () => {
    setSavingSystem(true);
    try {
      const r = await api.updateSystemSettings({
        trading_mode: tradingMode,
        security_firm: securityFirm || undefined,
        market: market || undefined,
        currency: currency || undefined,
        allowed_order_types: allowedOrderTypes || undefined,
      });
      alert(r.message || "システム設定を保存しました");
      refresh();
    } catch (e) { alert("保存エラー: " + String(e)); }
    finally { setSavingSystem(false); }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const r = await api.updateBotSettings({
        max_daily_loss: maxDailyLoss,
        stop_loss_pct: stopLossPct,
        take_profit_pct: takeProfitPct,
        stop_loss_pct_short: stopLossPctShort,
        take_profit_pct_short: takeProfitPctShort,
        max_positions: maxPositions,
        max_capital_per_symbol_pct: maxCapitalPct,
        enabled,
        long_enabled: longEnabled,
        short_enabled: shortEnabled,
        auto_start_enabled: autoStartEnabled,
        auto_start_time: autoStartEnabled ? autoStartTime : null,
        auto_end_time: autoStartEnabled ? autoEndTime : null,
        auto_close_before_end: autoCloseBeforeEnd,
        auto_close_minutes: autoCloseMinutes,
        base_capital: baseCapital,
      });
      alert(r.message);
      refresh();
    } catch (e) { alert("保存エラー: " + String(e)); }
    finally { setSaving(false); }
  };

  if (loading) return <div className="text-gray-400 p-8">読み込み中...</div>;

  return (
    <div className="max-w-4xl space-y-6">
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

        <div className="border-t border-gray-700 pt-3 mt-3">
          <h4 className="text-xs font-bold text-gray-400 mb-3">信用買い（ロング）</h4>
        </div>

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

        <div className="border-t border-gray-700 pt-3 mt-3">
          <h4 className="text-xs font-bold text-gray-400 mb-3">信用売り（ショート）</h4>
        </div>

        <label className="block text-xs text-gray-400">
          損切ライン（%）
          <input type="number" value={stopLossPctShort} onChange={e => setStopLossPctShort(Number(e.target.value))} min={0} step={0.1}
            className="mt-1 w-full bg-gray-800 rounded px-3 py-2 text-sm text-white" />
          <span className="text-gray-600">売却単価からの上昇率で自動決済（買戻し）。0 で無効。</span>
        </label>

        <label className="block text-xs text-gray-400">
          利確ライン（%）
          <input type="number" value={takeProfitPctShort} onChange={e => setTakeProfitPctShort(Number(e.target.value))} min={0} step={0.1}
            className="mt-1 w-full bg-gray-800 rounded px-3 py-2 text-sm text-white" />
          <span className="text-gray-600">売却単価からの下落率で自動決済（買戻し）。0 で無効。</span>
        </label>

        <label className="block text-xs text-gray-400">
          同時保有ポジション数上限
          <input type="number" value={maxPositions} onChange={e => setMaxPositions(Number(e.target.value))} min={0}
            className="mt-1 w-full bg-gray-800 rounded px-3 py-2 text-sm text-white" />
          <span className="text-gray-600">0 で無制限。</span>
        </label>

        <label className="block text-xs text-gray-400">
          1銘柄あたり資金配分上限（対資産総額%）
          <input type="number" value={maxCapitalPct} onChange={e => setMaxCapitalPct(Number(e.target.value))} min={0} step={1}
            className="mt-1 w-full bg-gray-800 rounded px-3 py-2 text-sm text-white" />
          <span className="text-gray-600">0 で無制限。</span>
        </label>

        <label className="block text-xs text-gray-400">
          基準元本（ドル）
          <input type="number" value={baseCapital} onChange={e => setBaseCapital(Number(e.target.value))} min={0} step={1000}
            className="mt-1 w-full bg-gray-800 rounded px-3 py-2 text-sm text-white" />
          <span className="text-gray-600">損益計算の起点となる総資産額。入金時に更新してください。</span>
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

      <div className="bg-gray-900 rounded-lg p-4 space-y-3">
        <h3 className="text-sm font-bold text-gray-300">取引方向のセーフティ</h3>
        <p className="text-xs text-gray-500">各方向の取引を個別にON/OFFできます。緊急時は両方OFFにすることで安全に停止できます。</p>
        <div className="grid grid-cols-2 gap-4">
          <label className="flex items-center gap-2 text-sm font-bold text-red-400">
            <input type="checkbox" checked={longEnabled} onChange={e => setLongEnabled(e.target.checked)}
              className="rounded bg-gray-800" />
            信用買い（ロング）を許可
          </label>
          <label className="flex items-center gap-2 text-sm font-bold text-green-400">
            <input type="checkbox" checked={shortEnabled} onChange={e => setShortEnabled(e.target.checked)}
              className="rounded bg-gray-800" />
            信用売り（ショート）を許可
          </label>
        </div>
      </div>

      <div className="bg-gray-900 rounded-lg p-4 space-y-3">
        <h3 className="text-sm font-bold text-gray-300">自動開始/終了</h3>
        <p className="text-xs text-gray-500">設定した時刻に取引ループを自動的に開始・終了します。時刻はすべて日本時間（JST）です。</p>

        <label className="flex items-center gap-2 text-sm text-gray-300">
          <input type="checkbox" checked={autoStartEnabled} onChange={e => setAutoStartEnabled(e.target.checked)}
            className="rounded bg-gray-800" />
          自動開始/終了を有効にする
        </label>
        <p className="text-xs text-gray-500">
          ONにすると指定時刻に取引ループが自動開始/終了します。手動での開始/終了は常に可能です。
        </p>

        <div className="grid grid-cols-2 gap-3">
          <label className="block text-xs text-gray-400">
            開始時刻
            <input type="time" value={autoStartTime} onChange={e => setAutoStartTime(e.target.value)}
              className="mt-1 w-full bg-gray-800 rounded px-3 py-2 text-sm text-white" />
            <span className="text-gray-600">例: 23:30</span>
          </label>
          <label className="block text-xs text-gray-400">
            終了時刻
            <input type="time" value={autoEndTime} onChange={e => setAutoEndTime(e.target.value)}
              className="mt-1 w-full bg-gray-800 rounded px-3 py-2 text-sm text-white" />
            <span className="text-gray-600">例: 06:00</span>
          </label>
        </div>

        <label className="flex items-center gap-2 text-sm text-gray-300">
          <input type="checkbox" checked={autoCloseBeforeEnd} onChange={e => setAutoCloseBeforeEnd(e.target.checked)}
            className="rounded bg-gray-800" />
          終了前に全ポジションを自動決済する
        </label>

        <label className="block text-xs text-gray-400">
          終了の何分前に決済するか
          <input type="number" value={autoCloseMinutes} onChange={e => setAutoCloseMinutes(Number(e.target.value))} min={1} max={60}
            className="mt-1 w-24 bg-gray-800 rounded px-3 py-2 text-sm text-white" />
          <span className="text-gray-600 ml-1">分前</span>
        </label>
      </div>

      <div className="bg-gray-900 rounded-lg p-4 space-y-3">
        <h3 className="text-sm font-bold text-gray-300">システム</h3>
        <label className="flex items-center gap-2 text-sm text-gray-300">
          <input type="checkbox" defaultChecked={false}
            onChange={e => { import("@/lib/debug").then(m => m.setDebugMode(e.target.checked)); }}
            className="rounded bg-gray-800" />
          デバッグモード（ダッシュボードに診断情報を表示）
        </label>
      </div>

      <div className="bg-gray-900 rounded-lg p-4 space-y-4">
        <h3 className="text-sm font-bold text-gray-300">接続設定</h3>
        <p className="text-xs text-gray-500">証券会社・市場・通貨などの接続設定です。変更すると次回の取引ループ起動時から反映されます。</p>

        <label className="block text-xs text-gray-400">
          取引モード
          <select value={tradingMode} onChange={e => setTradingMode(e.target.value)}
            className="mt-1 w-full bg-gray-800 rounded px-3 py-2 text-sm text-white">
            <option value="paper">paper（シミュレーション）</option>
            <option value="live">live（実取引）</option>
          </select>
        </label>

        <label className="block text-xs text-gray-400">
          証券会社
          <input type="text" value={securityFirm} onChange={e => setSecurityFirm(e.target.value)} placeholder="FUTUJP"
            className="mt-1 w-full bg-gray-800 rounded px-3 py-2 text-sm text-white" />
          <span className="text-gray-600">例: FUTUINC, FUTUJP。空欄で環境変数にフォールバック。</span>
        </label>

        <label className="block text-xs text-gray-400">
          取引市場
          <input type="text" value={market} onChange={e => setMarket(e.target.value)} placeholder="US"
            className="mt-1 w-full bg-gray-800 rounded px-3 py-2 text-sm text-white" />
          <span className="text-gray-600">例: US, JP。空欄で環境変数にフォールバック。</span>
        </label>

        <label className="block text-xs text-gray-400">
          通貨
          <input type="text" value={currency} onChange={e => setCurrency(e.target.value)} placeholder="JPY"
            className="mt-1 w-full bg-gray-800 rounded px-3 py-2 text-sm text-white" />
          <span className="text-gray-600">例: USD, JPY。空欄で証券会社から自動判定。</span>
        </label>

        <label className="block text-xs text-gray-400">
          許可注文種別
          <input type="text" value={allowedOrderTypes} onChange={e => setAllowedOrderTypes(e.target.value)} placeholder="NORMAL,MARKET"
            className="mt-1 w-full bg-gray-800 rounded px-3 py-2 text-sm text-white" />
          <span className="text-gray-600">カンマ区切り。空欄で環境変数にフォールバック。</span>
        </label>

        <button onClick={handleSaveSystem} disabled={savingSystem}
          className="px-5 py-2.5 rounded bg-blue-700 hover:bg-blue-600 text-sm font-bold transition-colors disabled:opacity-50">
          {savingSystem ? "保存中..." : "接続設定を保存"}
        </button>
      </div>

      <button onClick={handleSave} disabled={saving}
        className="px-5 py-2.5 rounded bg-green-700 hover:bg-green-600 text-sm font-bold transition-colors disabled:opacity-50">
        {saving ? "保存中..." : "Bot設定を保存"}
      </button>
    </div>
  );
}
