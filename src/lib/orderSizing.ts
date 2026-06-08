/** 株数指定と USD 金額指定。表示・保存とも USD 基準。 */

import { currencySymbol, formatMoney2 } from "./currency";
import type { PlaceOrderBody } from "./types";

export type OrderSizingMode = "qty" | "notional";

export function formatQty(qty: number): string {
  return Number(qty.toFixed(4)).toString();
}

export function notionalUsdFromParams(params: Record<string, unknown>): number {
  const usd = params.order_notional_usd;
  return usd != null && Number(usd) > 0 ? Number(usd) : 0;
}

function hasNotional(params: Record<string, unknown>): boolean {
  return notionalUsdFromParams(params) > 0;
}

export function notionalUsdFromOrder(o: {
  order_notional_usd?: number | null;
  sizing_method?: string | null;
}): number {
  if (o.order_notional_usd != null && o.order_notional_usd > 0) return o.order_notional_usd;
  return 0;
}

export const NOTIONAL_COLUMN_LABEL = "金額（USD）";

export function formatNotionalUsd(usd: number): string {
  if (usd <= 0) return "-";
  return `${currencySymbol("USD")}${formatMoney2(usd)}`;
}

/** 戦略一覧: 株数カラム */
export function formatStrategyQtyCell(params: Record<string, unknown>): string {
  if (hasNotional(params)) return "-";
  const q = params.qty;
  return q != null && Number(q) > 0 ? `${q}` : "-";
}

/** 戦略一覧: 金額カラム */
export function formatStrategyNotionalCell(params: Record<string, unknown>): string {
  return formatNotionalUsd(notionalUsdFromParams(params));
}

/** 保存済み parameters からサイズ指定モードを復元。 */
export function sizingModeFromParams(params: Record<string, unknown>): OrderSizingMode {
  return notionalUsdFromParams(params) > 0 ? "notional" : "qty";
}

/** 戦略保存用 parameters。選択モードのキーのみ返す。 */
export function buildStrategySizingParams(
  mode: OrderSizingMode,
  qty: number,
  orderNotionalUsd: number,
): Record<string, unknown> {
  if (mode === "notional") {
    return { order_notional_usd: Math.round(orderNotionalUsd * 100) / 100 };
  }
  return { qty };
}

export function validateSizing(
  mode: OrderSizingMode,
  qty: number,
  orderNotionalUsd: number,
): string | null {
  if (mode === "notional") {
    if (orderNotionalUsd > 0) return null;
    return "金額（USD）を入力してください。";
  }
  if (qty > 0) return null;
  return "株数を入力してください。";
}

/** 手動注文 API ボディ。選択モードのフィールドのみ返す。 */
export function buildPlaceOrderSizing(
  mode: OrderSizingMode,
  qty: number,
  orderNotionalUsd: number,
): Pick<PlaceOrderBody, "qty" | "order_notional_usd"> {
  if (mode === "notional") {
    return { order_notional_usd: Math.round(orderNotionalUsd * 100) / 100 };
  }
  return { qty };
}

export function formatOrderQtyCell(o: { qty: number }): string {
  return formatQty(o.qty);
}

export function formatOrderNotionalCell(o: {
  order_notional_usd?: number | null;
  sizing_method?: string | null;
}): string {
  const usd = notionalUsdFromOrder(o);
  if (usd > 0) return formatNotionalUsd(usd);
  if (o.sizing_method === "notional_usd" || o.sizing_method === "symbol_budget") {
    return "-";
  }
  return "-";
}

export function formatOrderConfirmLabel(o: {
  qty: number;
  order_notional_usd?: number | null;
  sizing_method?: string | null;
}): string {
  const usd = notionalUsdFromOrder(o);
  if (usd > 0) {
    return `${formatNotionalUsd(usd)}分（約 ${formatQty(o.qty)} 株）`;
  }
  return `${formatQty(o.qty)} 株`;
}

/** 戦略 parameters からフォーム用 USD 金額を復元 */
export function orderNotionalUsdFromParams(params: Record<string, unknown>): number {
  return notionalUsdFromParams(params);
}
