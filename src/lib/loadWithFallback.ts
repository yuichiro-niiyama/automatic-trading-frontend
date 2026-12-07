import { API_REQUEST_TIMEOUT_MS } from "./api";

function withHardTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`hard timeout (${ms}ms)`)), ms);
    promise.then(
      (v) => {
        clearTimeout(timer);
        resolve(v);
      },
      (e) => {
        clearTimeout(timer);
        reject(e);
      },
    );
  });
}

/** API 失敗・タイムアウト時にフォールバック値へ切り替える */
export async function loadWithFallback<T>(
  promise: Promise<T>,
  fallback: T,
  label?: string,
): Promise<{ data: T; fromFallback: boolean }> {
  try {
    const data = await withHardTimeout(promise, API_REQUEST_TIMEOUT_MS + 500);
    return { data, fromFallback: false };
  } catch (e) {
    console.warn(label ? `API fallback (${label})` : "API fallback", e);
    return { data: fallback, fromFallback: true };
  }
}