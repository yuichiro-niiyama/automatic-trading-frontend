export function currencySymbol(code: string): string {
  switch (code) {
    case "JPY": return "¥";
    case "USD": return "$";
    default: return "$";
  }
}

/** 金額を小数第2位まで四捨五入して表示用文字列にする。 */
export function formatMoney2(amount: number | string | null | undefined): string {
  const n = Number(amount ?? 0);
  if (!Number.isFinite(n)) return "-";
  return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
