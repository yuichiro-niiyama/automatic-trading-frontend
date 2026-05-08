"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { isDebugMode } from "@/lib/debug";
import type { BotStatus, DailyPnl, PositionSummary } from "@/lib/types";

const dayRangeJST = (dateStr: string) => {
  const d = new Date(dateStr + "T00:00:00");
  const isEDT = d.getMonth() >= 2 && d.getMonth() <= 10;
  const off = isEDT ? 13 : 14;
  const start = new Date(d);
  start.setHours(off + 4, 0, 0, 0);
  const end = new Date(d);
  end.setDate(end.getDate() + 1);
  end.setHours(off + 20 - 24, 0, 0, 0);
  const fmt = (dt: Date) =>
    `${dt.getMonth() + 1}/${dt.getDate()} ${String(dt.getHours()).padStart(2, "0")}:${String(dt.getMinutes()).padStart(2, "0")}`;
  const tz = isEDT ? "EDT" : "EST";
  return `${fmt(start)} 〜 ${fmt(end)} JST（ET 4:00〜20:00 ${tz}）`;
};

export default function Dashboard() {
  const [status, setStatus] = useState<BotStatus | null>(null);
  const [pnl, setPnl] = useState<DailyPnl | null>(null);
  const [positions, setPositions] = useState<PositionSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [intervalSec, setIntervalSec] = useState(10);

  const refresh = () => {
    Promise.all([api.getBotStatus(), api.getTodayPnl(), api.getPositions()])
      .then(([s, p, pos]) => { setStatus(s); setPnl(p); setPositions(pos); })
      .catch((e) => { console.error("Refresh failed:", e); })
      .finally(() => setLoading(false));
  };

  useEffect(() => { refresh(); }, []);

  useEffect(() => {
    if (!autoRefresh) return;
    const id = setInterval(refresh, intervalSec * 1000);
    return () => clearInterval(id);
  }, [autoRefresh, intervalSec]);

  const handleModeChange = async (mode: string) => {
    const isLive = mode === "live";
    if (isLive) {
      const ok = confirm(
        "【警告】実売買モード（LIVE）に切り替えます。\n\n" +
        "このモードでは実際の証券口座に注文が送信されます。\n" +
        "・資金が実際に動きます\n" +
        "・リスク設定を必ず確認してください\n" +
        "・緊急停止ボタンの場所を覚えておいてください\n\n" +
        "切り替えを続行しますか？"
      );
      if (!ok) return;
    }
    try {
      const r = await api.updateBotMode(mode, isLive);
      alert(r.message);
      refresh();
    } catch (e) { alert("モード切替エラー: " + String(e)); }
  };

  const handleStartBot = async () => {
    if (status?.loop_running) return;
    try {
      const r = await api.startBot();
      alert(r.message);
      refresh();
    } catch (e) { alert("起動エラー: " + String(e)); }
  };

  const handleStopBot = async () => {
    if (!status?.loop_running) return;
    try {
      const r = await api.stopBot();
      alert(r.message);
      refresh();
    } catch (e) { alert("停止エラー: " + String(e)); }
  };

  const handleEmergencyStop = async () => {
    const isActive = status?.emergency_stop_active;
    if (!isActive) {
      const ok = confirm(
        "【緊急停止】を実行します。\n\n" +
        "この操作により以下の処理が行われます：\n" +
        "・保有中の全ポジションを成行決済\n" +
        "・以降の新規注文をすべてブロック\n" +
        "・live→paper モードへの切替は可能\n\n" +
        "本当に実行しますか？"
      );
      if (!ok) return;
    }
    try {
      const r = await api.emergencyStop(!isActive);
      alert(r.message);
      refresh();
    } catch (e) { alert("エラー: " + String(e)); }
  };

  if (loading) return <div className="text-gray-400 p-8">読み込み中...</div>;

  const modeColor = status?.trading_mode === "live" ? "text-red-400" : "text-green-400";
  const plColor = (v: number) => v >= 0 ? "text-red-400" : "text-green-400";

  return (
    <div className="max-w-5xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold">ダッシュボード</h2>
        <p className="text-gray-500 text-sm mt-1">システム全体の状態とパフォーマンスの概要です。</p>
      </div>

      {isDebugMode() && positions?.message && positions.message !== "ok" && (
        <div className="p-3 bg-yellow-900/40 border border-yellow-700 rounded-lg text-yellow-300 text-sm">
          {positions.message}
        </div>
      )}

      {/* 市場セッション */}
      {positions?.message && (() => {
        const m = positions.message.match(/^\[(.+?)\]/);
        const s = m ? m[1] : null;
        if (!s || s.includes("DIAG")) return null;
        const color = s === "通常取引" ? "bg-green-700" : s === "プレマーケット" ? "bg-blue-700" : s === "アフターマーケット" ? "bg-purple-700" : "bg-gray-700";
        return <div className="flex items-center gap-2"><span className={`px-3 py-1 rounded-full text-xs font-bold ${color} text-white`}>{s}</span></div>;
      })()}

      {/* システム状態 */}
      <section>
        <h3 className="text-sm font-bold text-gray-400 mb-3 uppercase tracking-wide">システム状態</h3>
        <div className="grid grid-cols-3 gap-4">
          <Card label="取引モード" value={status?.trading_mode === "live" ? "LIVE（実売買）" : "PAPER（紙取引）"} color={modeColor}>
            <p className="text-xs text-gray-500 mt-1">
              {status?.trading_mode === "live"
                ? "実際の証券口座に注文が送信されます。十分注意してください。"
                : "moomooデモ環境で安全に取引を検証できます。"}
            </p>
          </Card>
          <Card label="緊急停止" value={status?.emergency_stop_active ? "作動中" : "解除"} color={status?.emergency_stop_active ? "text-red-500" : "text-gray-300"}>
            {status?.emergency_stop_active && status?.emergency_stop_reason && (
              <p className="text-xs text-red-400 mt-1">理由: {status.emergency_stop_reason}</p>
            )}
          </Card>
          <Card label="Bot自動運転" value={status?.loop_running ? "実行中" : "停止中"} color={status?.loop_running ? "text-green-400" : "text-gray-400"}>
            <p className="text-xs text-gray-500 mt-1">
              {status?.loop_running
                ? "シグナル評価・注文・リスク管理が自動実行されています。"
                : "起動ボタンを押すと自動取引ループが開始します。"}
            </p>
          </Card>
        </div>
      </section>

      {/* 資産・損益サマリ（本日分・moomoo準拠） */}
      <section>
        <h3 className="text-sm font-bold text-gray-400 mb-1 uppercase tracking-wide">本日の資産・損益</h3>
        <p className="text-xs text-gray-600 mb-3">{pnl?.date ? dayRangeJST(String(pnl.date)) : ""}</p>
        <div className="grid grid-cols-4 gap-4">
          <Card label="資産総額" value={`$${(
            positions?.total_assets != null ? Number(positions.total_assets).toLocaleString() : "-"
          )}`} color="text-white">
            <p className="text-xs text-gray-500 mt-1">moomoo口座の総額</p>
          </Card>
          <Card label="預り金" value={`$${Number(positions?.available_cash || 0).toLocaleString()}`} color="text-blue-400">
            <p className="text-xs text-gray-500 mt-1">現金残高</p>
          </Card>
          <Card label="時価評価額" value={`$${Number(positions?.total_market_value || 0).toLocaleString()}`} color="text-purple-400">
            <p className="text-xs text-gray-500 mt-1">保有ポジション</p>
          </Card>
          <Card label="前日比" value={`$${(() => {
            const d = pnl?.total_pl;
            return d != null ? (Number(d) >= 0 ? "+" : "") + Number(d).toFixed(2) : "-";
          })()}`} color={plColor(Number(pnl?.total_pl || 0))}>
            <p className="text-xs text-gray-500 mt-1">moomoo today_pl_val（評価+実現）</p>
          </Card>
          <Card label="前日比%" value={`${(() => {
            const base = pnl?.prev_day_assets;
            const diff = pnl?.total_pl;
            if (base == null || diff == null || Number(base) === 0) return "-";
            const pct = (Number(diff) / Number(base)) * 100;
            return `${pct >= 0 ? "+" : ""}${pct.toFixed(2)}%`;
          })()}`} color={plColor(Number(pnl?.total_pl || 0))}>
            <p className="text-xs text-gray-500 mt-1">前日資産比</p>
          </Card>
          <Card label="評価損益" value={`$${Number(pnl?.unrealized_pl || 0).toFixed(2)}`} color="text-yellow-400">
            <p className="text-xs text-gray-500 mt-1">保有中ポジション</p>
          </Card>
          <Card label="実現損益" value={`$${(() => {
            const r = pnl?.realized_pl;
            return r != null ? (Number(r) >= 0 ? "+" : "") + Number(r).toFixed(2) : "-";
          })()}`} color={plColor(Number(pnl?.realized_pl || 0))}>
            <p className="text-xs text-gray-500 mt-1">moomoo履歴から再構築</p>
          </Card>
        </div>
      </section>

      {/* 操作パネル */}
      <section>
        <h3 className="text-sm font-bold text-gray-400 mb-3 uppercase tracking-wide">操作</h3>
        <div className="flex gap-3 flex-wrap">
          {status?.loop_running ? (
            <button onClick={handleStopBot}
              className="px-5 py-2.5 rounded text-sm font-bold bg-yellow-700 hover:bg-yellow-600 transition-colors">
              取引ループ停止
            </button>
          ) : (
            <button onClick={handleStartBot}
              className="px-5 py-2.5 rounded text-sm font-bold bg-blue-700 hover:bg-blue-600 transition-colors">
              取引ループ開始
            </button>
          )}
          <button onClick={() => handleModeChange(status?.trading_mode === "live" ? "paper" : "live")}
            className={`px-5 py-2.5 rounded text-sm font-bold transition-colors ${
              status?.trading_mode === "live"
                ? "bg-green-700 hover:bg-green-600"
                : "bg-red-700 hover:bg-red-600"
            }`}>
            {status?.trading_mode === "live" ? "紙取引（PAPER）に戻す" : "実売買（LIVE）に切替"}
          </button>
          <button onClick={handleEmergencyStop}
            className={`px-5 py-2.5 rounded text-sm font-bold transition-colors ${
              status?.emergency_stop_active
                ? "bg-green-700 hover:bg-green-600"
                : "bg-red-700 hover:bg-red-600 animate-pulse"
            }`}>
            {status?.emergency_stop_active ? "緊急停止を解除" : "緊急停止（EMERGENCY STOP）"}
          </button>
          <button onClick={refresh} className="px-5 py-2.5 rounded bg-gray-700 hover:bg-gray-600 text-sm transition-colors">
            最新情報に更新
          </button>
          <button onClick={() => setAutoRefresh(!autoRefresh)}
            className={`px-5 py-2.5 rounded text-sm font-bold transition-colors ${
              autoRefresh ? "bg-green-700 hover:bg-green-600" : "bg-gray-700 hover:bg-gray-600"
            }`}>
            {autoRefresh ? "自動更新 ON" : "自動更新 OFF"}
          </button>
          {autoRefresh && (
            <label className="flex items-center gap-2 text-sm text-gray-400">
              間隔:
              <input type="number" min={1} max={300} value={intervalSec}
                onChange={e => setIntervalSec(Math.max(1, Number(e.target.value)))}
                className="w-16 px-2 py-1 rounded bg-gray-800 border border-gray-600 text-white text-center" />
              秒
            </label>
          )}
        </div>
        <div className="mt-3 p-3 bg-gray-900 rounded-lg text-xs text-gray-500 space-y-1">
          <p><strong className="text-gray-400">取引ループ:</strong> 開始すると監視銘柄のシグナル評価・注文・リスク管理が自動実行されます。取引モードに関わらず動作します。</p>
          <p><strong className="text-gray-400">取引モード切替:</strong> PAPER→LIVE は確認ダイアログで承諾が必要です。LIVE→PAPER は即時切り替わります。</p>
          <p><strong className="text-gray-400">緊急停止:</strong> 有効化すると全ポジションが成行決済され、新規注文がブロックされます。解除は手動のみです。</p>
        </div>
      </section>

      {/* 保有ポジション */}
      <section>
        <h3 className="text-sm font-bold text-gray-400 mb-3 uppercase tracking-wide">
          保有ポジション ({positions?.positions.length || 0}件)
        </h3>
        {positions?.positions.length ? (
          <div className="bg-gray-900 rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-gray-400 border-b border-gray-800 text-left">
                  <th className="p-3">銘柄</th>
                  <th className="p-3">保有数量</th>
                  <th className="p-3">平均取得単価</th>
                  <th className="p-3">更新日時</th>
                </tr>
              </thead>
              <tbody>
                {positions.positions.map(p => (
                  <tr key={p.id} className="border-b border-gray-800 hover:bg-gray-800/50">
                    <td className="p-3 font-bold">{p.symbol}</td>
                    <td className="p-3">{p.qty} 株</td>
                    <td className="p-3">${Number(p.avg_cost_price).toFixed(2)}</td>
                    <td className="p-3 text-gray-500 text-xs">{new Date(p.updated_at).toLocaleString("ja-JP")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="bg-gray-900 rounded-lg p-6 text-center text-gray-500">
            <p className="text-sm">保有ポジションはありません</p>
            <p className="text-xs mt-1">注文管理画面から新規注文を発行してください。</p>
          </div>
        )}
      </section>
    </div>
  );
}

function Card({ label, value, color, children }: { label: string; value: string; color: string; children?: React.ReactNode }) {
  return (
    <div className="bg-gray-900 rounded-lg p-4">
      <div className="text-xs text-gray-500 mb-1">{label}</div>
      <div className={`text-xl font-bold ${color}`}>{value}</div>
      {children}
    </div>
  );
}
