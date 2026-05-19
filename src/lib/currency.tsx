export function currencySymbol(code: string): string {
  switch (code) {
    case "JPY": return "¥";
    case "USD": return "$";
    default: return "$";
  }
}
