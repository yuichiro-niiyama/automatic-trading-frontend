"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "ダッシュボード", icon: "◆", desc: "Bot状態・資産・ポジションの概要" },
  { href: "/positions", label: "保有ポジション", icon: "▣", desc: "現在の建玉と資金状況" },
  { href: "/orders", label: "注文管理", icon: "◎", desc: "発注・注文一覧・キャンセル" },
  { href: "/strategy-sets", label: "戦略セット", icon: "⊞", desc: "戦略×銘柄セットで運用切替" },
  { href: "/watchlist", label: "監視銘柄", icon: "☰", desc: "監視対象の銘柄リスト管理" },
  { href: "/strategies", label: "戦略設定", icon: "⚙", desc: "SMAパラメータ・売買数量の設定" },
  { href: "/settings", label: "Bot設定", icon: "⊡", desc: "リスク上限・自動運転・基準元本" },
  { href: "/system-settings", label: "システム設定", icon: "◉", desc: "証券会社・市場・通貨の接続設定" },
  { href: "/backtest", label: "バックテスト", icon: "◈", desc: "過去データで戦略を検証" },
  { href: "/analytics", label: "チューニング分析", icon: "◐", desc: "銘柄・戦略の自動分析と調整案" },
  { href: "/audit", label: "監査ログ", icon: "◷", desc: "全操作の履歴を確認" },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-60 min-h-screen bg-gray-900 text-gray-300 p-4 flex flex-col gap-0.5">
      <div className="mb-4 px-2">
        <h1 className="text-lg font-bold text-white">自動売買システム</h1>
        <p className="text-xs text-gray-500 mt-0.5">Trading Bot Dashboard</p>
      </div>
      {links.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className={`flex items-center gap-2 px-3 py-2 rounded text-sm transition-colors group ${
            pathname === link.href
              ? "bg-gray-700 text-white"
              : "hover:bg-gray-800 hover:text-white"
          }`}
        >
          <span className="text-xs w-4">{link.icon}</span>
          <div>
            <div className="text-sm">{link.label}</div>
            <div className="text-[10px] text-gray-500 group-hover:text-gray-400">{link.desc}</div>
          </div>
        </Link>
      ))}
      <div className="mt-auto pt-4 border-t border-gray-800 text-xs text-gray-600 px-2 space-y-1">
        <div className="text-gray-500">バックエンドAPI</div>
        <a href="http://localhost:8000/api/docs" target="_blank" className="hover:text-gray-400 block">Swagger UI ↗</a>
        <a href="http://localhost:8000/api/health" target="_blank" className="hover:text-gray-400 block">ヘルスチェック ↗</a>
      </div>
    </aside>
  );
}
