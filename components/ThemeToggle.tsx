'use client';

import { useSyncExternalStore } from 'react';

type Theme = 'light' | 'dark';

function subscribe(callback: () => void) {
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  media.addEventListener('change', callback);
  return () => {
    observer.disconnect();
    media.removeEventListener('change', callback);
  };
}

function getTheme(): Theme {
  const attr = document.documentElement.dataset.theme;
  if (attr === 'light' || attr === 'dark') return attr;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/** D-16: 리포트 화면에만 두는 라이트/다크 전환. 선택은 이 기기에 저장 */
export function ThemeToggle() {
  const theme = useSyncExternalStore<Theme | null>(subscribe, getTheme, () => null);

  const toggle = () => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem('moneycode:theme', next);
    } catch {
      /* 무시 */
    }
  };

  if (!theme) return <span className="size-tap" aria-hidden />;
  return (
    <button
      type="button"
      onClick={toggle}
      className="rounded-control border border-border px-3 py-2 text-caption"
      aria-label={theme === 'dark' ? '밝은 화면으로 보기' : '어두운 화면으로 보기'}
    >
      {theme === 'dark' ? '☀ 밝게' : '☾ 어둡게'}
    </button>
  );
}
