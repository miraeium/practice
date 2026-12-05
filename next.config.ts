import type { NextConfig } from 'next';

/**
 * 보안 헤더 (implementation-plan.md §6)
 * CSP: Next.js의 인라인 하이드레이션 스크립트 때문에 script-src에 'unsafe-inline'을 둔다.
 *      nonce 방식은 모든 페이지를 동적 렌더링으로 바꿔 성능 목표(Lighthouse 90+)와 충돌 → v1은 정적 CSP.
 *      사용자 입력을 HTML로 렌더링하는 곳이 없어(React 이스케이프, 자체 마크다운 파서) 위험이 낮다.
 */
const isDev = process.env.NODE_ENV === 'development';
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self' https://challenges.cloudflare.com",
  'frame-src https://challenges.cloudflare.com',
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  agentRules: false,
  // 공유 카드(OG 이미지)가 읽는 부분 글꼴을 서버 함수에 포함 (D-27)
  outputFileTracingIncludes: {
    '/opengraph-image': ['./assets/fonts/**'],
    '/result/[id]/opengraph-image': ['./assets/fonts/**'],
  },
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      { source: '/result/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },
      { source: '/api/:path*', headers: [{ key: 'Cache-Control', value: 'no-store' }] },
    ];
  },
};

export default nextConfig;
