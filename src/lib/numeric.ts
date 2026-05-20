/** 整数入力として許可する文字列か。 */
export function isIntegerInput(raw: string): boolean {
  return /^\d*$/.test(raw);
}

/** 小数入力として許可する文字列か（空・途中入力 "1." を許容）。 */
export function isDecimalInput(raw: string): boolean {
  return /^\d*\.?\d*$/.test(raw);
}

export function parseIntegerInput(raw: string, fallback = 0): number {
  const trimmed = raw.trim();
  if (trimmed === "") return fallback;
  const n = parseInt(trimmed, 10);
  return Number.isFinite(n) ? n : fallback;
}

export function parseDecimalInput(raw: string, fallback = 0): number {
  const trimmed = raw.trim();
  if (trimmed === "" || trimmed === ".") return fallback;
  const n = parseFloat(trimmed);
  return Number.isFinite(n) ? n : fallback;
}

export function formatIntegerDisplay(n: number): string {
  if (!Number.isFinite(n)) return "0";
  return String(Math.round(n));
}

export function formatDecimalDisplay(n: number): string {
  if (!Number.isFinite(n)) return "0";
  return String(n);
}
