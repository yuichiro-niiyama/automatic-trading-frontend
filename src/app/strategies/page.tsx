"use client";

import { useCallback, useState } from "react";
import { api } from "@/lib/api";
import { loadWithFallback } from "@/lib/loadWithFallback";
import { applyIfLive, useDeferredMount } from "@/lib/staleFirst";
import NumericInput from "@/components/NumericInput";
import OrderSizingFields from "@/components/OrderSizingFields";
import {
  buildStrategySizingParams,
  formatStrategyNotionalCell,
  formatStrategyQtyCell,
  NOTIONAL_COLUMN_LABEL,
  type OrderSizingMode,
  orderNotionalUsdFromParams,
  sizingModeFromParams,
  validateSizing,
} from "@/lib/orderSizing";
import type { StrategyConfig } from "@/lib/types";

const KTYPE_LABELS: Record<string, string> = {
  K_1M: "1分足", K_5M: "5分足", K_15M: "15分足",
  K_30M: "30分足", K_60M: "1時間足", K_DAY: "日足",
};

const STRATEGY_TYPES: Record<string, string> = {
  sma_crossover: "SMAクロスオーバー",
  rsi: "RSI（逆張り）",
  bollinger: "ボリンジャースクイーズ",
  macd: "MACD",
  squeeze_breakout: "ボリンジャースクイーズ",
  ema_pullback: "EMAプルバック",
  vwap_reversion: "VWAP逆張り",
  orb_breakout: "ORBブレイクアウト",
};

type ParamDef = {
  key: string;
  label: string;
  type: "number" | "select";
  options?: [string, string][];
  min?: number;
  step?: string;
  default: number;
  section?: string;
  integer?: boolean;
};

const COMMON_FILTER_PARAMS: ParamDef[] = [
  { key: "volume_multiplier", label: "出来高フィルタ倍率", type: "number", min: 0, step: "0.1", default: 1.0, section: "共通フィルタ" },
  { key: "max_atr_pct", label: "ATR%上限", type: "number", min: 0, step: "0.1", default: 3.0, section: "共通フィルタ" },
  { key: "trend_window", label: "トレンドEMA期間", type: "number", min: 0, default: 50, section: "共通フィルタ", integer: true },
];

const STRATEGY_PARAMS: Record<string, ParamDef[]> = {
  sma_crossover: [
    { key: "short_window", label: "短期MA期間", type: "number", min: 2, default: 5, integer: true },
    { key: "long_window", label: "長期MA期間", type: "number", min: 3, default: 20, integer: true },
  ],
  rsi: [
    { key: "window", label: "RSI期間", type: "number", min: 5, default: 14, integer: true },
    { key: "oversold", label: "売られすぎ閾値", type: "number", min: 10, default: 25, integer: true },
    { key: "overbought", label: "買われすぎ閾値", type: "number", min: 50, default: 75, integer: true },
  ],
  bollinger: [
    { key: "window", label: "BB期間", type: "number", min: 5, default: 20, integer: true },
    { key: "num_std", label: "標準偏差倍率", type: "number", min: 1, step: "0.1", default: 2 },
    { key: "squeeze_lookback", label: "スクイーズ判定期間", type: "number", min: 5, default: 20, integer: true },
  ],
  squeeze_breakout: [
    { key: "window", label: "BB期間", type: "number", min: 5, default: 20, integer: true },
    { key: "num_std", label: "標準偏差倍率", type: "number", min: 1, step: "0.1", default: 2 },
    { key: "squeeze_lookback", label: "スクイーズ判定期間", type: "number", min: 5, default: 20, integer: true },
  ],
  macd: [
    { key: "fast", label: "短期EMA", type: "number", min: 3, default: 12, integer: true },
    { key: "slow", label: "長期EMA", type: "number", min: 10, default: 26, integer: true },
    { key: "signal_period", label: "シグナル期間", type: "number", min: 3, default: 9, integer: true },
  ],
  ema_pullback: [
    { key: "fast_ema", label: "短期EMA期間", type: "number", min: 5, default: 20, integer: true },
    { key: "slow_ema", label: "長期EMA期間", type: "number", min: 10, default: 50, integer: true },
    { key: "pullback_pct", label: "プルバック許容率(%)", type: "number", min: 0.1, step: "0.1", default: 0.4 },
  ],
  vwap_reversion: [
    { key: "deviation_sigma", label: "乖離シグマ倍率", type: "number", min: 0.5, step: "0.1", default: 1.5 },
  ],
  orb_breakout: [
    { key: "opening_minutes", label: "オープニングレンジ(分)", type: "number", min: 5, default: 30, integer: true },
    { key: "candle_minutes", label: "ローソク足(分)", type: "number", min: 1, default: 5, integer: true },
  ],
};

function getParamsForType(type: string): ParamDef[] {
  return [...(STRATEGY_PARAMS[type] || []), ...COMMON_FILTER_PARAMS];
}

function getFilterHint(key: string): string {
  switch (key) {
    case "volume_multiplier": return "平均出来高の何倍以上でシグナルを有効にするか。0=無効";
    case "max_atr_pct": return "ボラティリティ上限（対価格%）。これを超えるとシグナル抑制。0=無効";
    case "trend_window": return "同足EMAトレンドとの方向一致を確認する期間。0=無効";
    default: return "";
  }
}

function formatParams(s: StrategyConfig): string {
  const p = s.parameters;
  switch (s.strategy_type) {
    case "sma_crossover": return `短期MA=${p.short_window ?? 5}, 長期MA=${p.long_window ?? 20}`;
    case "rsi": return `期間=${p.window ?? 14}, 売られすぎ=${p.oversold ?? 25}, 買われすぎ=${p.overbought ?? 75}`;
    case "bollinger":
    case "squeeze_breakout": return `期間=${p.window ?? 20}, σ=${p.num_std ?? 2.0}, スクイーズ判定=${p.squeeze_lookback ?? 20}`;
    case "macd": return `短期EMA=${p.fast ?? 12}, 長期EMA=${p.slow ?? 26}, シグナル=${p.signal_period ?? 9}`;
    case "ema_pullback": return `短期EMA=${p.fast_ema ?? 20}, 長期EMA=${p.slow_ema ?? 50}, 許容率=${p.pullback_pct ?? 0.4}%`;
    case "vwap_reversion": return `乖離σ=${p.deviation_sigma ?? 1.5}倍`;
    case "orb_breakout": return `レンジ=${p.opening_minutes ?? 30}分, 足=${p.candle_minutes ?? 5}分`;
    default: return JSON.stringify(p);
  }
}

export default function StrategiesPage() {
  const [strategies, setStrategies] = useState<StrategyConfig[]>([]);

  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [strategyType, setStrategyType] = useState("sma_crossover");
  const [params, setParams] = useState<Record<string, number>>({});
  const [sizingMode, setSizingMode] = useState<OrderSizingMode>("notional");
  const [qty, setQty] = useState(0);
  const [orderNotionalUsd, setOrderNotionalUsd] = useState(50);
  const [ktype, setKtype] = useState("K_5M");

  const refresh = useCallback(async () => {
    const { data, fromFallback } = await loadWithFallback(api.getStrategies(), [], "strategies");
    applyIfLive(fromFallback, data, setStrategies);
  }, []);

  useDeferredMount(() => {
    void refresh();
  });

  const resetForm = () => {
    setShowForm(false); setEditId(null); setName("");
    setStrategyType("sma_crossover"); setParams({});
    setSizingMode("notional");
    setQty(0); setOrderNotionalUsd(50);
    setKtype("K_5M");
  };

  const initParamsForType = (type: string, existing?: Record<string, unknown>) => {
    const defs = getParamsForType(type);
    const init: Record<string, number> = {};
    for (const d of defs) {
      const raw = existing?.[d.key];
      init[d.key] = raw != null ? Number(raw) : d.default;
    }
    setParams(init);
  };

  const handleTypeChange = (type: string) => {
    setStrategyType(type);
    initParamsForType(type);
  };

  const handleSubmit = async () => {
    if (!name.trim()) return alert("戦略名を入力してください。");
    const sizingErr = validateSizing(sizingMode, qty, orderNotionalUsd);
    if (sizingErr) return alert(sizingErr);
    try {
      const allParams: Record<string, unknown> = {
        ...params,
        ...buildStrategySizingParams(sizingMode, qty, orderNotionalUsd),
        ktype,
      };
      if (editId) {
        await api.updateStrategy(editId, { name, parameters: allParams });
      } else {
        await api.createStrategy({
          name: name.trim(), strategy_type: strategyType,
          parameters: allParams,
        });
      }
      resetForm(); refresh();
    } catch (e) { alert("保存エラー: " + String(e)); }
  };

  const handleEdit = (s: StrategyConfig) => {
    setEditId(s.id); setName(s.name); setStrategyType(s.strategy_type);
    initParamsForType(s.strategy_type, s.parameters);
    setSizingMode(sizingModeFromParams(s.parameters));
    setQty(s.parameters.qty != null ? Number(s.parameters.qty) : 0);
    setOrderNotionalUsd(orderNotionalUsdFromParams(s.parameters) || 50);
    setKtype(String(s.parameters.ktype ?? "K_5M"));
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("この戦略を削除しますか？")) return;
    try { await api.deleteStrategy(id); refresh(); }
    catch (e) { alert("削除エラー: " + String(e)); }
  };

  if (showForm) {
    return (
      <div className="max-w-4xl space-y-6">
        <div>
          <h2 className="text-2xl font-bold">{editId ? "戦略を編集" : "新規戦略を作成"}</h2>
          <p className="text-gray-500 text-sm mt-1">
            {editId ? "戦略のパラメータを編集します。" : "新しい売買戦略を登録します。"}
          </p>
        </div>
        <div className="bg-gray-900 rounded-lg p-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs text-gray-400">
              戦略名
              <input value={name} onChange={e => setName(e.target.value)}
                className="mt-1 w-full bg-gray-800 rounded px-3 py-2 text-sm text-white" placeholder="例: RSI Mean Revert" />
            </label>
            <label className="text-xs text-gray-400">
              戦略タイプ
              {editId ? (
                <div className="mt-1 w-full bg-gray-800 rounded px-3 py-2 text-sm text-gray-400">
                  {STRATEGY_TYPES[strategyType] || strategyType}
                </div>
              ) : (
                <select value={strategyType} onChange={e => handleTypeChange(e.target.value)}
                  className="mt-1 w-full bg-gray-800 rounded px-3 py-2 text-sm text-white">
                  {Object.entries(STRATEGY_TYPES).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              )}
            </label>
            {(() => {
              const allParams = getParamsForType(strategyType);
              const strategyParams = allParams.filter(d => d.section !== "共通フィルタ");
              const filterParams = allParams.filter(d => d.section === "共通フィルタ");
              return (
                <>
                  {strategyParams.map(pd => (
                    <label key={pd.key} className="text-xs text-gray-400">
                      {pd.label}
                      <NumericInput
                        value={Number(params[pd.key] ?? pd.default)}
                        onChange={v => setParams({ ...params, [pd.key]: v })}
                        integer={pd.integer}
                      />
                    </label>
                  ))}
                  {filterParams.length > 0 && (
                    <div className="col-span-2 border-t border-gray-700 pt-3 mt-1">
                      <div className="text-xs text-gray-500 mb-2 font-bold">共通フィルタ設定（0 で無効）</div>
                    </div>
                  )}
                  {filterParams.map(pd => (
                    <label key={pd.key} className="text-xs text-gray-400">
                      {pd.label}
                      <NumericInput
                        value={Number(params[pd.key] ?? pd.default)}
                        onChange={v => setParams({ ...params, [pd.key]: v })}
                        integer={pd.integer}
                      />
                      <span className="text-gray-600">{getFilterHint(pd.key)}</span>
                    </label>
                  ))}
                </>
              );
            })()}
            <OrderSizingFields
              mode={sizingMode}
              onModeChange={setSizingMode}
              qty={qty}
              onQtyChange={setQty}
              orderNotionalUsd={orderNotionalUsd}
              onOrderNotionalUsdChange={setOrderNotionalUsd}
            />
            <label className="text-xs text-gray-400">
              ローソク足種別
              <select value={ktype} onChange={e => setKtype(e.target.value)}
                className="mt-1 w-full bg-gray-800 rounded px-3 py-2 text-sm text-white">
                {Object.entries(KTYPE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="flex gap-2 pt-2">
            <button onClick={handleSubmit}
              className="px-5 py-2.5 rounded bg-green-700 hover:bg-green-600 text-sm font-bold transition-colors">
              保存
            </button>
            <button onClick={resetForm}
              className="px-5 py-2.5 rounded bg-gray-700 hover:bg-gray-600 text-sm transition-colors">
              キャンセル（一覧に戻る）
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">戦略設定</h2>
          <p className="text-gray-500 text-sm mt-1">SMA / RSI / ボリンジャー / MACD 戦略を管理します。</p>
        </div>
        <button onClick={() => { resetForm(); initParamsForType("sma_crossover"); setShowForm(true); }}
          className="px-4 py-2 rounded bg-blue-700 hover:bg-blue-600 text-sm font-bold transition-colors">
          ＋ 新規戦略
        </button>
      </div>

      {strategies.length === 0 ? (
        <div className="bg-gray-900 rounded-lg p-8 text-center text-gray-500 text-sm">
          戦略が登録されていません。「新規戦略」ボタンから追加してください。
        </div>
      ) : (
        <div className="bg-gray-900 rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-gray-400 border-b border-gray-800 text-left">
                <th className="p-3">戦略名</th>
                <th className="p-3">タイプ</th>
                <th className="p-3">パラメータ</th>
                <th className="p-3">足種別</th>
                <th className="p-3">株数</th>
                <th className="p-3">{NOTIONAL_COLUMN_LABEL}</th>
                <th className="p-3">操作</th>
              </tr>
            </thead>
            <tbody>
              {strategies.map(s => (
                <tr key={s.id} className="border-b border-gray-800 hover:bg-gray-800/50">
                  <td className="p-3 font-bold">{s.name}</td>
                  <td className="p-3 text-xs">{STRATEGY_TYPES[s.strategy_type] || s.strategy_type}</td>
                  <td className="p-3 text-xs text-gray-400 font-mono">{formatParams(s)}</td>
                  <td className="p-3">{KTYPE_LABELS[String(s.parameters.ktype ?? "K_5M")] ?? s.parameters.ktype}</td>
                  <td className="p-3">{formatStrategyQtyCell(s.parameters)}</td>
                  <td className="p-3">{formatStrategyNotionalCell(s.parameters)}</td>
                  <td className="p-3">
                    <div className="flex gap-2">
                      <button onClick={() => handleEdit(s)}
                        className="text-xs px-2 py-1 rounded bg-gray-700 hover:bg-gray-600">編集</button>
                      <button onClick={() => handleDelete(s.id)}
                        className="text-xs px-2 py-1 rounded bg-red-900 hover:bg-red-800 text-red-300">削除</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
