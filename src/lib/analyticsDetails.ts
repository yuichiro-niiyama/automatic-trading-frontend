/** 分析イベント details の表示用ヘルパー。 */

import type { ClosedLotRow } from "./types";

const INTENT_LABELS: Record<string, string> = {
  open_long: "ロング建",
  open_short: "ショート建",
  close_long: "ロング決",
  cover_short: "ショート戻",
};

/** position_intent を日本語ラベルに変換する。 */
export function formatPositionIntent(intent: unknown): string | null {
  if (typeof intent !== "string" || !intent) return null;
  return INTENT_LABELS[intent] ?? intent;
}

/** closed_lots 配列を短い文字列にまとめる。 */
export function formatClosedLots(raw: unknown): string | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const parts: string[] = [];
  for (const row of raw) {
    if (!row || typeof row !== "object") continue;
    const lot = row as ClosedLotRow;
    const id = lot.entry_broker_order_id;
    const qty = lot.qty;
    if (id && qty != null) {
      parts.push(`${id.slice(-8)}×${qty}`);
    }
  }
  return parts.length ? parts.join(", ") : null;
}

/** イベント details から主要フィールドを1行に要約する。 */
export function summarizeEventDetails(details: Record<string, unknown> | null): string {
  if (!details) return "";
  const chunks: string[] = [];
  const intent = formatPositionIntent(details.position_intent);
  if (intent) chunks.push(`意図:${intent}`);
  const lots = formatClosedLots(details.closed_lots);
  if (lots) chunks.push(`紐付:${lots}`);
  const closeReason = details.close_reason;
  if (typeof closeReason === "string" && closeReason) {
    chunks.push(`理由:${closeReason}`);
  }
  return chunks.join(" ");
}
