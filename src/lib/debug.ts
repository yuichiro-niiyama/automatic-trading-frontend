const KEY = "debug_mode";

export function isDebugMode(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(KEY) === "true";
}

export function setDebugMode(on: boolean): void {
  localStorage.setItem(KEY, String(on));
}
