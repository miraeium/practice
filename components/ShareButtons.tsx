'use client';

import { useState } from 'react';

/** D-19: v1은 링크 복사 + 시스템 공유 시트. 이미지 저장은 v1.1 */
export function ShareButtons({ typeCode, nickname }: { typeCode: string; nickname: string }) {
  const [copied, setCopied] = useState(false);
  const url = typeof window === 'undefined' ? '' : window.location.href.split('?')[0] ?? '';
  const text = `내 머니ID는 ${typeCode} ${nickname}! 나는 돈을 어떻게 관리하는 사람일까? 15문항으로 알아보세요`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };
  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: '머니ID', text, url });
      } catch {
        /* 사용자가 닫음 */
      }
    } else {
      await copy();
    }
  };

  return (
    <div className="grid grid-cols-2 gap-2">
      <button type="button" className="btn-secondary" onClick={() => void share()}>
        친구에게 공유하기
      </button>
      <button type="button" className="btn-secondary" onClick={() => void copy()} aria-live="polite">
        {copied ? '복사했어요' : '링크 복사'}
      </button>
    </div>
  );
}
