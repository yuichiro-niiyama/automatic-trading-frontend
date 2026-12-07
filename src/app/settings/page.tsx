"use client";

import { useCallback, useState } from "react";
import { api } from "@/lib/api";
import NumericInput from "@/components/NumericInput";
import BrokerConnectionBanner from "@/components/BrokerConnectionBanner";
import { DEFAULT_BOT_STATUS } from "@/lib/defaults";
import { loadWithFallback } from "@/lib/loadWithFallback";
import { useDeferredMount } from "@/lib/staleFirst";
import type { BotStatus } from "@/lib/types";

export default function SettingsPage() {
  const [status, setStatus] = useState<BotStatus>(DEFAULT_BOT_STATUS);
  const [brokerDegraded, setBrokerDegraded] = useState(false);
  const [saving, setSaving] = useState(false);

  const [baseCapital, setBaseCapital] = useState(320);
  const [entryCooldownMin, setEntryCooldownMin] = useState(45);
  const [maxDailyLoss, setMaxDailyLoss] = useState(1000);
  const [stopLossPct, setStopLossPct] = useState(5);
  const [takeProfitPct, setTakeProfitPct] = useState(10);
  const [stopLossPctShort, setStopLossPctShort] = useState(5);
  const [takeProfitPctShort, setTakeProfitPctShort] = useState(10);
  const [maxPositions, setMaxPositions] = useState(5);
  const [maxCapitalPct, setMaxCapitalPct] = useState(20);
  const [enabled, setEnabled] = useState(false);
  const [longEnabled, setLongEnabled] = useState(true);
  const [shortEnabled, setShortEnabled] = useState(true);
  const [autoStartEnabled, setAutoStartEnabled] = useState(false);
  const [autoStartTime, setAutoStartTime] = useState("23:30");
  const [autoEndTime, setAutoEndTime] = useState("06:00");
  const [autoCloseBeforeEnd, setAutoCloseBeforeEnd] = useState(true);
  const [autoCloseMinutes, setAutoCloseMinutes] = useState(5);

  const refresh = useCallback(async () => {
    const { data: s, fromFallback } = await loadWithFallback(
        api.getBotStatus(),
        DEFAULT_BOT_STATUS,
        "bot/status",
      );
      setBrokerDegraded(fromFallback);
      if (!fromFallback) {
        setStatus(s);
        setBaseCapital(Number(s.base_capital || 0));
        setEntryCooldownMin(s.entry_cooldown_after_stop_loss_min ?? 45);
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
      }
  }, []);

  useDeferredMount(() => {
    void refresh();
  });

  const handleSave = async () => {
    setSaving(true);
    try {
      const r = await api.updateBotSettings({
        base_capital: baseCapital,
        entry_cooldown_after_stop_loss_min: entryCooldownMin,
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
      });
      alert(r.message);
      refresh();
    } catch (e) { alert("保存エラー: " + String(e)); }
    finally { setSaving(false); }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Bot設定</h2>
        <p className="text-gray-500 text-sm mt-1">リスク上限・自動運転の設定を管理します。</p>
      </div>

      <BrokerConnectionBanner show={brokerDegraded} />

      <div className="bg-gray-900 rounded-lg p-4 space-y-4">
        <h3 className="text-sm font-bold text-gray-300">運用資金</h3>
        <p className="text-xs text-gray-500">
          注文サイズ・資金配分・上限計算の基準となる元本（USD）。moomoo 口座残高とは別に、あなたが運用すると決めた金額を設定します。
        </p>

        <label className="block text-xs text-gray-400">
          基準元本（USD）
          <NumericInput value={baseCapital} onChange={setBaseCapital} />
          <span className="text-gray-600">例: 320 = 約5万円（160円/USD）。`use_symbol_budget` や 1銘柄配分% の計算に使用。</span>
        </label>
      </div>

      <div className="bg-gray-900 rounded-lg p-4 space-y-4">
        <h3 className="text-sm font-bold text-gray-300">リスク管理</h3>

        <label className="block text-xs text-gray-400">
          日次最大損失上限（USD）
          <NumericInput value={maxDailyLoss} onChange={setMaxDailyLoss} />
          <span className="text-gray-600">0 で無制限。USD 建て。例: 10 = $10。この額を超える損失で新規注文がブロックされます。</span>
        </label>

        <div className="border-t border-gray-700 pt-3 mt-3">
          <h4 className="text-xs font-bold text-gray-400 mb-3">信用買い（ロング）</h4>
        </div>

        <label className="block text-xs text-gray-400">
          損切ライン（%）
          <NumericInput value={stopLossPct} onChange={setStopLossPct} />
          <span className="text-gray-600">取得単価からの下落率で自動決済。0 で無効。</span>
        </label>

        <label className="block text-xs text-gray-400">
          利確ライン（%）
          <NumericInput value={takeProfitPct} onChange={setTakeProfitPct} />
          <span className="text-gray-600">取得単価からの上昇率で自動決済。0 で無効。</span>
        </label>

        <div className="border-t border-gray-700 pt-3 mt-3">
          <h4 className="text-xs font-bold text-gray-400 mb-3">信用売り（ショート）</h4>
        </div>

        <label className="block text-xs text-gray-400">
          損切ライン（%）
          <NumericInput value={stopLossPctShort} onChange={setStopLossPctShort} />
          <span className="text-gray-600">売却単価からの上昇率で自動決済（買戻し）。0 で無効。</span>
        </label>

        <label className="block text-xs text-gray-400">
          利確ライン（%）
          <NumericInput value={takeProfitPctShort} onChange={setTakeProfitPctShort} />
          <span className="text-gray-600">売却単価からの下落率で自動決済（買戻し）。0 で無効。</span>
        </label>

        <label className="block text-xs text-gray-400">
          同時保有ポジション数上限
          <NumericInput value={maxPositions} onChange={setMaxPositions} integer />
          <span className="text-gray-600">0 で無制限。</span>
        </label>

        <label className="block text-xs text-gray-400">
          1銘柄あたり資金配分上限（対基準元本%）
          <NumericInput value={maxCapitalPct} onChange={setMaxCapitalPct} />
          <span className="text-gray-600">基準元本 × この% が1銘柄の上限。0 で無制限。</span>
        </label>

        <label className="block text-xs text-gray-400">
          損切後クールダウン（分）
          <NumericInput value={entryCooldownMin} onChange={setEntryCooldownMin} integer />
          <span className="text-gray-600">損切後、同一銘柄の新規買いをブロックする時間。0 で無効。例: 45 = 約9本（5分足）。</span>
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
          <NumericInput
            value={autoCloseMinutes}
            onChange={setAutoCloseMinutes}
            integer
            className="mt-1 w-24 bg-gray-800 rounded px-3 py-2 text-sm text-white"
          />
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

      <button onClick={handleSave} disabled={saving}
        className="px-5 py-2.5 rounded bg-green-700 hover:bg-green-600 text-sm font-bold transition-colors disabled:opacity-50">
        {saving ? "保存中..." : "設定を保存"}
      </button>
    </div>
  );
}
