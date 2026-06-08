"use client";

import NumericInput from "@/components/NumericInput";
import {
  NOTIONAL_COLUMN_LABEL,
  type OrderSizingMode,
} from "@/lib/orderSizing";

type OrderSizingFieldsProps = {
  mode: OrderSizingMode;
  onModeChange: (mode: OrderSizingMode) => void;
  qty: number;
  onQtyChange: (qty: number) => void;
  orderNotionalUsd: number;
  onOrderNotionalUsdChange: (usd: number) => void;
  inputClassName?: string;
  className?: string;
};

export default function OrderSizingFields({
  mode,
  onModeChange,
  qty,
  onQtyChange,
  orderNotionalUsd,
  onOrderNotionalUsdChange,
  inputClassName = "mt-1 w-full bg-gray-800 rounded px-3 py-2 text-sm text-white",
  className = "col-span-2 space-y-2",
}: OrderSizingFieldsProps) {
  return (
    <div className={className}>
      <div className="text-xs text-gray-400">注文サイズ</div>
      <div className="flex flex-wrap gap-4 text-sm">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="radio"
            name="order-sizing-mode"
            checked={mode === "notional"}
            onChange={() => onModeChange("notional")}
            className="accent-blue-600"
          />
          <span>金額指定（USD）</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="radio"
            name="order-sizing-mode"
            checked={mode === "qty"}
            onChange={() => onModeChange("qty")}
            className="accent-blue-600"
          />
          <span>株数指定</span>
        </label>
      </div>
      {mode === "notional" ? (
        <label className="text-xs text-gray-400 block">
          {NOTIONAL_COLUMN_LABEL}
          <NumericInput
            value={orderNotionalUsd}
            onChange={onOrderNotionalUsdChange}
            className={inputClassName}
          />
          <span className="text-gray-600">例: 50 = NVDA を $50 分購入（株価から株数を自動計算）</span>
        </label>
      ) : (
        <label className="text-xs text-gray-400 block">
          株数
          <NumericInput
            value={qty}
            onChange={onQtyChange}
            className={inputClassName}
          />
          <span className="text-gray-600">例: 10 = 10 株（金額 $50 とは無関係）</span>
        </label>
      )}
    </div>
  );
}
