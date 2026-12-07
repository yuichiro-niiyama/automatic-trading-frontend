import { useEffect, useRef } from "react";

/** 初回ペイント（初期値表示）の後にバックグラウンド処理を開始する */
export function useDeferredMount(effect: () => void | (() => void)) {
  const effectRef = useRef(effect);
  effectRef.current = effect;

  useEffect(() => {
    let cleanup: void | (() => void);
    const id = requestAnimationFrame(() => {
      cleanup = effectRef.current();
    });
    return () => {
      cancelAnimationFrame(id);
      if (typeof cleanup === "function") cleanup();
    };
  }, []);
}

/** API が生きているときだけ state を上書き（失敗時は初期表示を維持） */
export function applyIfLive<T>(fromFallback: boolean, data: T, apply: (value: T) => void) {
  if (!fromFallback) apply(data);
}