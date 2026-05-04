"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { WatchlistItem } from "@/lib/types";

type Props = {
  value: string;
  onChange: (symbol: string) => void;
  placeholder?: string;
  required?: boolean;
};

export default function SymbolSelector({ value, onChange, placeholder = "例: US.AAPL", required }: Props) {
  const [items, setItems] = useState<WatchlistItem[]>([]);

  useEffect(() => {
    api.getWatchlist().then(setItems).catch(() => {});
  }, []);

  return (
    <div>
      <label className="text-xs text-gray-400 mb-1 block">
        銘柄コード {required && <span className="text-red-400">*</span>}
      </label>
      <input
        className="w-full bg-gray-800 rounded p-2.5 text-sm"
        placeholder={placeholder}
        value={value}
        onChange={e => onChange(e.target.value)}
        list="symbol-list"
      />
      <datalist id="symbol-list">
        {items.map(i => (
          <option key={i.id} value={i.symbol}>{i.symbol} — {i.name}</option>
        ))}
      </datalist>
      {items.length > 0 && (
        <div className="flex gap-1 mt-1 flex-wrap">
          {items.map(i => (
            <button
              key={i.id}
              type="button"
              onClick={() => onChange(i.symbol)}
              className={`text-[10px] px-2 py-0.5 rounded ${
                value === i.symbol
                  ? "bg-blue-700 text-white"
                  : "bg-gray-800 text-gray-400 hover:bg-gray-700"
              }`}
              title={i.name}
            >
              {i.symbol}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
