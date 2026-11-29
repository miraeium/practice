'use client';

import Script from 'next/script';
import { useEffect, useRef } from 'react';

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: { sitekey: string; callback: (t: string) => void; 'expired-callback': () => void; appearance?: string; language?: string }) => string;
      remove: (id: string) => void;
    };
  }
}

/**
 * Cloudflare Turnstile 위젯(보이지 않는 방식 우선). 사이트 키는 공개값.
 * 키가 없으면 Cloudflare 공식 테스트 키(항상 통과)를 쓴다 — 로컬 개발 전용.
 */
const TEST_SITE_KEY = '1x00000000000000000000AA';

export function Turnstile({ onToken }: { onToken: (token: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const idRef = useRef<string | null>(null);
  const sitekey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || TEST_SITE_KEY;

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

  return (
    <>
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" strategy="lazyOnload" onLoad={mount} />
      <div ref={ref} />
    </>
  );
}
