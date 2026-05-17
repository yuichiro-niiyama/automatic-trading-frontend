"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type {
  StrategyConfig,
  StrategySetDetailResponse,
  StrategySetResponse,
  WatchlistItem,
} from "@/lib/types";

const STRATEGY_TYPE_LABELS: Record<string, string> = {
  sma_crossover: "SMAクロスオーバー",
  rsi: "RSI（逆張り）",
  bollinger: "ボリンジャースクイーズ",
  macd: "MACD",
  squeeze_breakout: "ボリンジャースクイーズ",
  ema_pullback: "EMAプルバック",
  vwap_reversion: "VWAP逆張り",
  orb_breakout: "ORBブレイクアウト",
};

export default function StrategySetsPage() {
  const [sets, setSets] = useState<StrategySetResponse[]>([]);
  const [loading, setLoading] = useState(true);

  // セット作成/編集
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [formEnabled, setFormEnabled] = useState(false);

  // 詳細表示
  const [detailId, setDetailId] = useState<string | null>(null);
  const [detail, setDetail] = useState<StrategySetDetailResponse | null>(null);

  // マスタデータ（選択肢用）
  const [availableStrategies, setAvailableStrategies] = useState<StrategyConfig[]>([]);
  const [availableWatchlist, setAvailableWatchlist] = useState<WatchlistItem[]>([]);
  const [selectedStrategyId, setSelectedStrategyId] = useState("");
  const [selectedWatchlistId, setSelectedWatchlistId] = useState("");

  const refresh = () => {
    api.getStrategySets().then(setSets).catch(console.error).finally(() => setLoading(false));
  };

  useEffect(() => { refresh(); }, []);

  const refreshDetail = async (id: string) => {
    const d = await api.getStrategySet(id);
    setDetail(d);
    setDetailId(id);
  };

  const loadMasters = () => {
    api.getStrategies().then(setAvailableStrategies).catch(console.error);
    api.getWatchlist().then(setAvailableWatchlist).catch(console.error);
  };

  const resetForm = () => {
    setShowForm(false); setEditId(null);
    setName(""); setDescription(""); setFormEnabled(false);
  };

  const handleSaveSet = async () => {
    if (!name.trim()) return alert("セット名を入力してください。");
    try {
      if (editId) {
        await api.updateStrategySet(editId, { name, description, enabled: formEnabled });
      } else {
        await api.createStrategySet({ name, description, enabled: formEnabled });
      }
      resetForm(); refresh();
    } catch (e) { alert("保存エラー: " + String(e)); }
  };

  const handleDeleteSet = async (id: string) => {
    if (!confirm("このセットと紐づく全戦略・銘柄を削除しますか？")) return;
    try { await api.deleteStrategySet(id); setDetailId(null); setDetail(null); refresh(); }
    catch (e) { alert("削除エラー: " + String(e)); }
  };

  const handleActivate = async (id: string) => {
    try { await api.activateStrategySet(id); refresh(); if (detailId) refreshDetail(detailId); }
    catch (e) { alert("有効化エラー: " + String(e)); }
  };

  const handleAddStrategy = async () => {
    if (!detailId || !selectedStrategyId) return;
    try {
      await api.addStrategyToSet(detailId, selectedStrategyId);
      setSelectedStrategyId("");
      refreshDetail(detailId);
    } catch (e) { alert("追加エラー: " + String(e)); }
  };

  const handleToggleStrategy = async (itemId: string, enabled: boolean) => {
    if (!detailId) return;
    try { await api.updateSetStrategy(detailId, itemId, { enabled }); refreshDetail(detailId); }
    catch (e) { alert("更新エラー: " + String(e)); }
  };

  const handleRemoveStrategy = async (itemId: string) => {
    if (!detailId || !confirm("この戦略をセットから外しますか？")) return;
    try { await api.removeStrategyFromSet(detailId, itemId); refreshDetail(detailId); }
    catch (e) { alert("削除エラー: " + String(e)); }
  };

  const handleAddSymbol = async () => {
    if (!detailId || !selectedWatchlistId) return;
    try {
      await api.addSymbolToSet(detailId, selectedWatchlistId);
      setSelectedWatchlistId("");
      refreshDetail(detailId);
    } catch (e) { alert("追加エラー: " + String(e)); }
  };

  const handleRemoveSymbol = async (itemId: string) => {
    if (!detailId || !confirm("この銘柄をセットから外しますか？")) return;
    try { await api.removeSymbolFromSet(detailId, itemId); refreshDetail(detailId); }
    catch (e) { alert("削除エラー: " + String(e)); }
  };

  if (loading) return <div className="text-gray-400 p-8">読み込み中...</div>;

  if (showForm) {
    return (
      <div className="max-w-2xl space-y-6">
        <div>
          <h2 className="text-2xl font-bold">{editId ? "セットを編集" : "新規セットを作成"}</h2>
          <p className="text-gray-500 text-sm mt-1">
            {editId ? "セット名や説明を編集します。" : "新しい戦略セットを作成します。保存後に戦略と銘柄を紐づけてください。"}
          </p>
        </div>
        <div className="bg-gray-900 rounded-lg p-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs text-gray-400">
              セット名
              <input value={name} onChange={e => setName(e.target.value)}
                className="mt-1 w-full bg-gray-800 rounded px-3 py-2 text-sm text-white"
                placeholder="例: デイトレ大型株セット" />
            </label>
            <label className="text-xs text-gray-400">
              説明（任意）
              <input value={description} onChange={e => setDescription(e.target.value)}
                className="mt-1 w-full bg-gray-800 rounded px-3 py-2 text-sm text-white"
                placeholder="例: $100万口座向け、Nasdaq100中心" />
            </label>
          </div>
          <label className="flex items-center gap-2 text-xs text-gray-400">
            <input type="checkbox" checked={formEnabled} onChange={e => setFormEnabled(e.target.checked)}
              className="rounded bg-gray-800" />
            保存後すぐに有効化する（他セットは自動無効化）
          </label>
          <div className="flex gap-2 pt-2">
            <button onClick={handleSaveSet}
              className="px-5 py-2.5 rounded bg-green-700 hover:bg-green-600 text-sm font-bold transition-colors">保存</button>
            <button onClick={resetForm}
              className="px-5 py-2.5 rounded bg-gray-700 hover:bg-gray-600 text-sm transition-colors">キャンセル（一覧に戻る）</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">戦略セット</h2>
          <p className="text-gray-500 text-sm mt-1">
            登録済みの戦略と監視銘柄をセットに束ね、ワンクリックで運用を切り替えます。
            {sets.some(s => s.enabled) && (
              <span className="text-green-400 ml-2">
                アクティブ: {sets.find(s => s.enabled)?.name}
              </span>
            )}
          </p>
        </div>
        <button onClick={() => { resetForm(); setShowForm(true); }}
          className="px-4 py-2 rounded bg-blue-700 hover:bg-blue-600 text-sm font-bold transition-colors">
          ＋ 新規セット
        </button>
      </div>

      {/* セット一覧 */}
      {sets.length === 0 ? (
        <div className="bg-gray-900 rounded-lg p-8 text-center text-gray-500 text-sm">
          セットが登録されていません。「新規セット」から追加してください。
        </div>
      ) : (
        <div className="bg-gray-900 rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-gray-400 border-b border-gray-800 text-left">
                <th className="p-3">セット名</th>
                <th className="p-3">説明</th>
                <th className="p-3">内容</th>
                <th className="p-3">状態</th>
                <th className="p-3">操作</th>
              </tr>
            </thead>
            <tbody>
              {sets.map(s => (
                <tr key={s.id} className={`border-b border-gray-800 ${s.enabled ? "bg-green-900/20" : "hover:bg-gray-800/50"}`}>
                  <td className="p-3 font-bold">{s.name}</td>
                  <td className="p-3 text-xs text-gray-400 max-w-xs truncate">{s.description || "-"}</td>
                  <td className="p-3 text-xs text-gray-400">
                    戦略 {s.strategy_count ?? 0} 件 / 銘柄 {s.symbol_count ?? 0} 件
                  </td>
                  <td className="p-3">
                    <span className={`text-xs px-2 py-1 rounded font-bold ${
                      s.enabled ? "bg-green-800 text-green-300" : "bg-gray-800 text-gray-400"
                    }`}>
                      {s.enabled ? "アクティブ" : "無効"}
                    </span>
                  </td>
                  <td className="p-3">
                    <div className="flex gap-2">
                      <button onClick={() => { refreshDetail(s.id); loadMasters(); }}
                        className="text-xs px-2 py-1 rounded bg-blue-800 hover:bg-blue-700 text-blue-200 font-bold">詳細</button>
                      <button onClick={() => { setEditId(s.id); setName(s.name); setDescription(s.description || ""); setFormEnabled(s.enabled); setShowForm(true); }}
                        className="text-xs px-2 py-1 rounded bg-gray-700 hover:bg-gray-600">編集</button>
                      {!s.enabled && (
                        <button onClick={() => handleActivate(s.id)}
                          className="text-xs px-2 py-1 rounded bg-green-800 hover:bg-green-700 text-green-300">有効化</button>
                      )}
                      <button onClick={() => handleDeleteSet(s.id)}
                        className="text-xs px-2 py-1 rounded bg-red-900 hover:bg-red-800 text-red-300">削除</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* セット詳細：戦略＋銘柄の紐づけ管理 */}
      {detailId && detail && (
        <div className="bg-gray-900 rounded-lg p-4 space-y-6 border border-gray-700">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-lg font-bold">{detail.name} の内訳</h3>
              {detail.description && <p className="text-xs text-gray-400 mt-1">{detail.description}</p>}
            </div>
            <div className="flex gap-2">
              {!detail.enabled && (
                <button onClick={() => handleActivate(detailId)}
                  className="px-4 py-2 rounded bg-green-700 hover:bg-green-600 text-sm font-bold transition-colors">
                  このセットを有効化
                </button>
              )}
              <button onClick={() => { setDetailId(null); setDetail(null); }}
                className="px-4 py-2 rounded bg-gray-700 hover:bg-gray-600 text-sm transition-colors">閉じる</button>
            </div>
          </div>

          {/* 戦略一覧 */}
          <div>
            <div className="flex justify-between items-center mb-3">
              <h4 className="text-sm font-bold text-gray-400 uppercase tracking-wide">
                紐づけ戦略（{detail.strategies.length}件）
              </h4>
            </div>

            <div className="bg-gray-800 rounded-lg p-3 mb-3 border border-gray-700">
              <p className="text-xs text-gray-500 mb-2">登録済みの戦略設定から選択して追加します。</p>
              <div className="flex gap-2 items-end">
                <select value={selectedStrategyId} onChange={e => setSelectedStrategyId(e.target.value)}
                  className="flex-1 bg-gray-700 rounded px-3 py-2 text-sm text-white">
                  <option value="">-- 戦略を選択 --</option>
                  {availableStrategies.map(st => (
                    <option key={st.id} value={st.id}>
                      [{STRATEGY_TYPE_LABELS[st.strategy_type] || st.strategy_type}] {st.name}
                    </option>
                  ))}
                </select>
                <button onClick={handleAddStrategy}
                  className="px-3 py-2 rounded bg-green-700 hover:bg-green-600 text-xs font-bold transition-colors shrink-0">
                  ＋ 追加
                </button>
              </div>
            </div>

            {detail.strategies.length === 0 ? (
              <div className="text-xs text-gray-500 bg-gray-800 rounded p-3">戦略が紐づけられていません。</div>
            ) : (
              <div className="bg-gray-800 rounded-lg overflow-hidden">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-gray-500 border-b border-gray-700 text-left">
                      <th className="p-2">戦略名</th>
                      <th className="p-2">タイプ</th>
                      <th className="p-2 w-16">有効</th>
                      <th className="p-2 w-16">削除</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detail.strategies.map(item => (
                      <tr key={item.id} className={`border-b border-gray-700 ${item.enabled ? "" : "opacity-40"}`}>
                        <td className="p-2 font-bold">{item.strategy_name}</td>
                        <td className="p-2 text-gray-400">{STRATEGY_TYPE_LABELS[item.strategy_type] || item.strategy_type}</td>
                        <td className="p-2">
                          <button onClick={() => handleToggleStrategy(item.id, !item.enabled)}
                            className={`text-xs px-2 py-0.5 rounded font-bold ${
                              item.enabled ? "bg-green-800 text-green-300" : "bg-gray-700 text-gray-500"
                            }`}>
                            {item.enabled ? "ON" : "OFF"}
                          </button>
                        </td>
                        <td className="p-2">
                          <button onClick={() => handleRemoveStrategy(item.id)}
                            className="text-xs px-2 py-0.5 rounded bg-red-900 hover:bg-red-800 text-red-300">削除</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* 監視銘柄一覧 */}
          <div>
            <div className="flex justify-between items-center mb-3">
              <h4 className="text-sm font-bold text-gray-400 uppercase tracking-wide">
                監視銘柄（{detail.symbols.length}件）
              </h4>
            </div>

            <div className="bg-gray-800 rounded-lg p-3 mb-3 border border-gray-700">
              <p className="text-xs text-gray-500 mb-2">登録済みの監視銘柄から選択して追加します。</p>
              <div className="flex gap-2 items-end">
                <select value={selectedWatchlistId} onChange={e => setSelectedWatchlistId(e.target.value)}
                  className="flex-1 bg-gray-700 rounded px-3 py-2 text-sm text-white">
                  <option value="">-- 監視銘柄を選択 --</option>
                  {availableWatchlist.map(w => (
                    <option key={w.id} value={w.id}>
                      {w.symbol} — {w.name} ({w.market})
                    </option>
                  ))}
                </select>
                <button onClick={handleAddSymbol}
                  className="px-3 py-2 rounded bg-green-700 hover:bg-green-600 text-xs font-bold transition-colors shrink-0">
                  ＋ 追加
                </button>
              </div>
            </div>

            {detail.symbols.length === 0 ? (
              <div className="text-xs text-gray-500 bg-gray-800 rounded p-3">監視銘柄が紐づけられていません。</div>
            ) : (
              <div className="bg-gray-800 rounded-lg overflow-hidden">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-gray-500 border-b border-gray-700 text-left">
                      <th className="p-2">コード</th>
                      <th className="p-2">銘柄名</th>
                      <th className="p-2">市場</th>
                      <th className="p-2 w-16">削除</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detail.symbols.map(sym => (
                      <tr key={sym.id} className="border-b border-gray-700 hover:bg-gray-700/50">
                        <td className="p-2 font-mono font-bold">{sym.symbol}</td>
                        <td className="p-2 text-gray-400">{sym.name}</td>
                        <td className="p-2 text-gray-500">{sym.market}</td>
                        <td className="p-2">
                          <button onClick={() => handleRemoveSymbol(sym.id)}
                            className="text-xs px-2 py-0.5 rounded bg-red-900 hover:bg-red-800 text-red-300">削除</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
