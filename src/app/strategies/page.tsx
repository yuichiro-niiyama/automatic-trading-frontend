"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { StrategyConfig } from "@/lib/types";

const KTYPE_LABELS: Record<string, string> = {
  K_1M: "1分足",
  K_5M: "5分足",
  K_15M: "15分足",
  K_30M: "30分足",
  K_60M: "1時間足",
  K_DAY: "日足",
};

export default function StrategiesPage() {
  const [strategies, setStrategies] = useState<StrategyConfig[]>([]);
  const [loading, setLoading] = useState(true);

  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [shortWindow, setShortWindow] = useState(5);
  const [longWindow, setLongWindow] = useState(20);
  const [qty, setQty] = useState(10);
  const [ktype, setKtype] = useState("K_DAY");
  const [enabled, setEnabled] = useState(false);

  const refresh = () => {
    api.getStrategies()
      .then(setStrategies)
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { refresh(); }, []);

  const resetForm = () => {
    setShowForm(false);
    setEditId(null);
    setName("");
    setShortWindow(5);
    setLongWindow(20);
    setQty(10);
    setKtype("K_DAY");
    setEnabled(false);
  };

  const handleSubmit = async () => {
    if (!name.trim()) return alert("戦略名を入力してください。");
    try {
      if (editId) {
        await api.updateStrategy(editId, {
          name,
          parameters: { short_window: shortWindow, long_window: longWindow, qty, ktype },
          enabled,
        });
      } else {
        await api.createStrategy({
          name: name.trim(),
          strategy_type: "sma_crossover",
          parameters: { short_window: shortWindow, long_window: longWindow, qty, ktype },
          enabled,
        });
      }
      resetForm();
      refresh();
    } catch (e) { alert("保存エラー: " + String(e)); }
  };

  const handleEdit = (s: StrategyConfig) => {
    setEditId(s.id);
    setName(s.name);
    setShortWindow(Number(s.parameters.short_window) || 5);
    setLongWindow(Number(s.parameters.long_window) || 20);
    setQty(Number(s.parameters.qty) || 10);
    setKtype(String(s.parameters.ktype ?? "K_DAY"));
    setEnabled(s.enabled);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("この戦略を削除しますか？")) return;
    try {
      await api.deleteStrategy(id);
      refresh();
    } catch (e) { alert("削除エラー: " + String(e)); }
  };

  const handleToggle = async (s: StrategyConfig) => {
    try {
      await api.updateStrategy(s.id, { enabled: !s.enabled });
      refresh();
    } catch (e) { alert("更新エラー: " + String(e)); }
  };

  if (loading) return <div className="text-gray-400 p-8">読み込み中...</div>;

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">戦略設定</h2>
          <p className="text-gray-500 text-sm mt-1">SMAクロスオーバー戦略のパラメータを管理します。</p>
        </div>
        <button onClick={() => { resetForm(); setShowForm(true); }}
          className="px-4 py-2 rounded bg-blue-700 hover:bg-blue-600 text-sm font-bold transition-colors">
          ＋ 新規戦略
        </button>
      </div>

      {showForm && (
        <div className="bg-gray-900 rounded-lg p-4 space-y-3">
          <h3 className="text-sm font-bold text-gray-300">{editId ? "戦略を編集" : "新規戦略を作成"}</h3>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs text-gray-400">
              戦略名
              <input value={name} onChange={e => setName(e.target.value)}
                className="mt-1 w-full bg-gray-800 rounded px-3 py-2 text-sm text-white" placeholder="例: SMA Crossover - AAPL" />
            </label>
            <label className="text-xs text-gray-400">
              売買数量（株）
              <input type="number" value={qty} onChange={e => setQty(Number(e.target.value))} min={1}
                className="mt-1 w-full bg-gray-800 rounded px-3 py-2 text-sm text-white" />
            </label>
            <label className="text-xs text-gray-400">
              短期MA期間
              <input type="number" value={shortWindow} onChange={e => setShortWindow(Number(e.target.value))} min={2}
                className="mt-1 w-full bg-gray-800 rounded px-3 py-2 text-sm text-white" />
            </label>
            <label className="text-xs text-gray-400">
              長期MA期間
              <input type="number" value={longWindow} onChange={e => setLongWindow(Number(e.target.value))} min={3}
                className="mt-1 w-full bg-gray-800 rounded px-3 py-2 text-sm text-white" />
            </label>
            <label className="text-xs text-gray-400">
              ローソク足種別
              <select value={ktype} onChange={e => setKtype(e.target.value)}
                className="mt-1 w-full bg-gray-800 rounded px-3 py-2 text-sm text-white">
                <option value="K_1M">1分足</option>
                <option value="K_5M">5分足</option>
                <option value="K_15M">15分足</option>
                <option value="K_30M">30分足</option>
                <option value="K_60M">1時間足</option>
                <option value="K_DAY">日足</option>
              </select>
            </label>
          </div>
          <label className="flex items-center gap-2 text-xs text-gray-400">
            <input type="checkbox" checked={enabled} onChange={e => setEnabled(e.target.checked)}
              className="rounded bg-gray-800" />
            有効にする（取引ループがこの戦略を使用します）
          </label>
          <div className="flex gap-2">
            <button onClick={handleSubmit}
              className="px-4 py-2 rounded bg-green-700 hover:bg-green-600 text-sm font-bold transition-colors">
              保存
            </button>
            <button onClick={resetForm}
              className="px-4 py-2 rounded bg-gray-700 hover:bg-gray-600 text-sm transition-colors">
              キャンセル
            </button>
          </div>
        </div>
      )}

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
                <th className="p-3">短期MA</th>
                <th className="p-3">長期MA</th>
                <th className="p-3">足種別</th>
                <th className="p-3">数量</th>
                <th className="p-3">有効</th>
                <th className="p-3">操作</th>
              </tr>
            </thead>
            <tbody>
              {strategies.map(s => (
                <tr key={s.id} className="border-b border-gray-800 hover:bg-gray-800/50">
                  <td className="p-3 font-bold">{s.name}</td>
                  <td className="p-3">{String(s.parameters.short_window ?? "-")}</td>
                  <td className="p-3">{String(s.parameters.long_window ?? "-")}</td>
                  <td className="p-3">{KTYPE_LABELS[String(s.parameters.ktype ?? "K_DAY")] ?? s.parameters.ktype}</td>
                  <td className="p-3">{String(s.parameters.qty ?? "-")} 株</td>
                  <td className="p-3">
                    <button onClick={() => handleToggle(s)}
                      className={`text-xs px-2 py-1 rounded font-bold ${
                        s.enabled ? "bg-green-800 text-green-300" : "bg-gray-800 text-gray-400"
                      }`}>
                      {s.enabled ? "有効" : "無効"}
                    </button>
                  </td>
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
