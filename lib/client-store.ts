'use client';

/** 브라우저 저장소를 React 외부 저장소처럼 구독(useSyncExternalStore용) */
const EVENT = 'moneycode:storage';

export function subscribeStorage(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener(EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(EVENT, callback);
  };
}

export function readLocal(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeLocal(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* 저장 불가 브라우저는 무시 */
  }
  window.dispatchEvent(new Event(EVENT));
}
