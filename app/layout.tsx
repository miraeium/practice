import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import './globals.css';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: '머니ID — 15문항으로 찾는 나의 금융 성향', template: '%s · 머니ID' },
  description: '나는 돈을 어떻게 관리하는 사람일까? 15문항, 약 100초. 나의 강점과 이번 달 해볼 일을 알려드려요.',
  openGraph: { siteName: '머니ID', locale: 'ko_KR', type: 'website' },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FFFFFF' },
    { media: '(prefers-color-scheme: dark)', color: '#0B132B' },
  ],
};

/** 저장된 테마(D-16)를 그리기 전에 적용해 깜빡임 방지 */
const THEME_SCRIPT = `try{var t=localStorage.getItem('moneycode:theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
