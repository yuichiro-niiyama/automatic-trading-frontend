"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { WatchlistItem } from "@/lib/types";

export default function WatchlistPage() {
  const [items, setItems] = useState<WatchlistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [symbol, setSymbol] = useState("");
  const [name, setName] = useState("");

  const refresh = () => api.getWatchlist().then(setItems).catch(console.error);
  useEffect(() => { refresh().finally(() => setLoading(false)); }, []);

  const add = async () => {
    if (!symbol) { alert("銘柄コードを入力してください。"); return; }
    try {
      await api.addWatchlist(symbol.toUpperCase(), name || symbol);
      setSymbol(""); setName(""); refresh();
    } catch (e) { alert("追加エラー: " + String(e)); }
  };

  const toggle = async (id: string, enabled: boolean) => {
    try { await api.toggleWatchlist(id, !enabled); refresh(); } catch (e) { alert(String(e)); }
  };

  const remove = async (id: string, sym: string) => {
    if (!confirm(`${sym} を監視リストから削除しますか？`)) return;
    try { await api.deleteWatchlist(id); refresh(); } catch (e) { alert(String(e)); }
  };

  if (loading) return <div className="text-gray-400 p-8">読み込み中...</div>;

  const enabledCount = items.filter(i => i.enabled).length;

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold">監視銘柄</h2>
        <p className="text-gray-500 text-sm mt-1">売買シグナル評価の対象となる銘柄リストです。有効にした銘柄のみシグナル評価の対象になります。</p>
      </div>

      {/* 追加フォーム */}
      <section className="bg-gray-900 rounded-lg p-5 space-y-3">
        <h3 className="font-bold">銘柄を追加</h3>
        <p className="text-xs text-gray-500 -mt-2">moomoo証券で取引可能な米国株コードを入力してください（US.から始まるコード）。</p>
        <div className="flex gap-3">
          <div className="flex-1">
            <label className="text-xs text-gray-400 mb-1 block">銘柄コード <span className="text-red-400">*</span></label>
            <input className="w-full bg-gray-800 rounded p-2.5 text-sm" placeholder="例: US.NVDA"
              value={symbol} onChange={e => setSymbol(e.target.value)}
              onKeyDown={e => e.key === "Enter" && add()} />
          </div>
          <div className="w-40">
            <label className="text-xs text-gray-400 mb-1 block">表示名（任意）</label>
            <input className="w-full bg-gray-800 rounded p-2.5 text-sm" placeholder="例: NVIDIA"
              value={name} onChange={e => setName(e.target.value)}
              onKeyDown={e => e.key === "Enter" && add()} />
          </div>
          <div className="flex items-end">
            <button onClick={add} className="px-5 py-2.5 rounded bg-blue-700 hover:bg-blue-600 text-sm font-bold transition-colors">
              追加
            </button>
          </div>
        </div>
      </section>

      {/* 一覧 */}
      <section>
        <h3 className="text-sm font-bold text-gray-400 mb-3 uppercase tracking-wide">
          登録銘柄（{items.length}件 / 有効 {enabledCount}件）
        </h3>
        {items.length ? (
          <div className="bg-gray-900 rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-gray-400 border-b border-gray-800 text-left">
                  <th className="p-3">銘柄コード</th>
                  <th className="p-3">表示名</th>
                  <th className="p-3">市場</th>
                  <th className="p-3">状態</th>
                  <th className="p-3">操作</th>
                </tr>
              </thead>
              <tbody>
                {items.map(i => (
                  <tr key={i.id} className="border-b border-gray-800 hover:bg-gray-800/50">
                    <td className="p-3 font-bold">{i.symbol}</td>
                    <td className="p-3">{i.name}</td>
                    <td className="p-3 text-gray-400 text-xs">{i.market}</td>
                    <td className="p-3">
                      {i.enabled
                        ? <span className="text-green-400 text-xs font-bold">有効（シグナル評価対象）</span>
                        : <span className="text-gray-500 text-xs">無効（スキップ）</span>}
                    </td>
                    <td className="p-3 flex gap-3">
                      <button onClick={() => toggle(i.id, i.enabled)}
                        className={`text-xs font-bold ${i.enabled ? "text-yellow-400 hover:text-yellow-300" : "text-green-400 hover:text-green-300"}`}>
                        {i.enabled ? "無効にする" : "有効にする"}
                      </button>
                      <button onClick={() => remove(i.id, i.symbol)}
                        className="text-xs text-red-400 hover:text-red-300 font-bold">
                        削除
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="bg-gray-900 rounded-lg p-6 text-center text-gray-500">
            <p className="text-sm">監視銘柄が登録されていません</p>
            <p className="text-xs mt-1">上のフォームから銘柄を追加してください。</p>
          </div>
        )}
      </section>
    </div>
  );
}
