'use client';

import Script from 'next/script';
import { useEffect, useRef } from 'react';

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: { sitekey: string; callback: (t: string) => void; 'expired-callback': () => void; appearance?: string; language?: string }) => string;
      remove: (id: string) => void;
      reset: (id: string) => void;
    };
  }
}

/**
 * Cloudflare Turnstile 위젯(보이지 않는 방식 우선). 사이트 키는 공개값(NEXT_PUBLIC_TURNSTILE_SITE_KEY).
 * 토큰은 한 번만 쓸 수 있으므로, 서버가 신청을 거절하면 부모가 resetSignal을 올려 새 토큰을 받는다.
 */
type Props = { onToken: (token: string) => void; resetSignal?: number };

export function Turnstile({ onToken, resetSignal = 0 }: Props) {
  if (!process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && process.env.NODE_ENV !== 'production') {
    return <DevTurnstile onToken={onToken} resetSignal={resetSignal} />;
  }
  return <TurnstileWidget onToken={onToken} resetSignal={resetSignal} />;
}

/** 로컬 개발: 사이트 키가 없으면 개발용 토큰을 바로 넘긴다(서버도 개발 모드에서만 받아줌) */
function DevTurnstile({ onToken, resetSignal }: Required<Props>) {
  useEffect(() => onToken('dev-turnstile-bypass'), [onToken, resetSignal]);
  return <p className="text-caption text-text-muted">개발 모드: 자동 입력 방지 생략</p>;
}

function TurnstileWidget({ onToken, resetSignal }: Required<Props>) {
  const ref = useRef<HTMLDivElement>(null);
  const idRef = useRef<string | null>(null);
  const sitekey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? '';

  const mount = () => {
    if (!ref.current || !window.turnstile || idRef.current) return;
    idRef.current = window.turnstile.render(ref.current, {
      sitekey,
      callback: onToken,
      'expired-callback': () => onToken(''),
      appearance: 'interaction-only',
      language: 'ko',
    });
  };

  useEffect(() => {
    mount();
    return () => {
      if (idRef.current && window.turnstile) window.turnstile.remove(idRef.current);
      idRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 거절된 뒤: 쓰인 토큰을 버리고 새 확인을 받는다(보통 1초 안팎)
  useEffect(() => {
    if (resetSignal === 0) return;
    onToken('');
    if (idRef.current && window.turnstile) window.turnstile.reset(idRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetSignal]);

  return (
    <>
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" strategy="lazyOnload" onLoad={mount} />
      <div ref={ref} />
    </>
  );
}
