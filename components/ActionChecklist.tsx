'use client';

import { useSyncExternalStore } from 'react';
import { readLocal, subscribeStorage, writeLocal } from '@/lib/client-store';
import { Markdown } from './Markdown';

/** 30일 액션 체크 — 이 기기(localStorage)에만 저장, 서버로 보내지 않음 */
export function ActionChecklist({ markdown, storageKey }: { markdown: string; storageKey: string }) {
  const raw = useSyncExternalStore(subscribeStorage, () => readLocal(storageKey), () => null);
  let done: boolean[] = [];
  try {
    done = raw ? (JSON.parse(raw) as boolean[]) : [];
  } catch {
    done = [];
  }

  const toggle = (i: number) => {
    const next = [...done];
    next[i] = !next[i];
    writeLocal(storageKey, JSON.stringify(next));
  };

  return (
    <Markdown
      source={markdown}
      renderCheck={(label, i, content) => (
        <label className="flex cursor-pointer gap-3">
          <input
            type="checkbox"
            checked={Boolean(done[i])}
            onChange={() => toggle(i)}
            className="mt-1 size-5 flex-none accent-[rgb(var(--c-primary))]"
            aria-label={label}
          />
          <span className={done[i] ? 'text-text-muted line-through' : ''}>{content}</span>
        </label>
      )}
    />
  );
}
