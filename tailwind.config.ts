import type { Config } from 'tailwindcss';

/**
 * 머니ID Tailwind 설정 — 값은 app/globals.css의 CSS 변수에서 온다.
 * 다크모드는 변수 교체로 처리하므로 dark: 접두사를 쓸 필요가 없다.
 * 규격 문서: docs/design/design-system.md
 */
const withAlpha = (name: string): string => `rgb(var(--c-${name}) / <alpha-value>)`;

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './emails/**/*.{ts,tsx}'],
  darkMode: ['selector', '[data-theme="dark"]'],
  theme: {
    screens: {
      sm: '480px',
      md: '768px',
      lg: '1024px',
    },
    extend: {
      colors: {
        bg: withAlpha('bg'),
        surface: withAlpha('surface'),
        'surface-2': withAlpha('surface-2'),
        border: withAlpha('border'),
        'border-strong': withAlpha('border-strong'),
        text: withAlpha('text'),
        'text-muted': withAlpha('text-muted'),
        primary: withAlpha('primary'),
        'on-primary': withAlpha('on-primary'),
        accent: withAlpha('accent'),
        'accent-strong': withAlpha('accent-strong'),
        'accent-soft': withAlpha('accent-soft'),
        'gauge-track': withAlpha('gauge-track'),
        'gauge-fill': withAlpha('gauge-fill'),
        focus: withAlpha('focus'),
        danger: withAlpha('danger'),
        success: withAlpha('success'),
        'notice-bg': withAlpha('notice-bg'),
        'notice-text': withAlpha('notice-text'),
      },
      fontFamily: {
        sans: ['var(--font-sans)'],
      },
      /* 모바일 우선 타이포 스케일 — [크기, { 행간, 굵기, 자간 }] */
      fontSize: {
        display: ['2.5rem', { lineHeight: '3rem', fontWeight: '800', letterSpacing: '0.02em' }],      // 40/48 유형 코드
        h1: ['1.75rem', { lineHeight: '2.25rem', fontWeight: '700', letterSpacing: '-0.01em' }],        // 28/36 닉네임·페이지 제목
        h2: ['1.375rem', { lineHeight: '1.875rem', fontWeight: '700', letterSpacing: '-0.01em' }],      // 22/30 문항·섹션 제목
        h3: ['1.125rem', { lineHeight: '1.625rem', fontWeight: '700' }],                                 // 18/26 블록 제목
        body: ['1rem', { lineHeight: '1.625rem', fontWeight: '400' }],                                   // 16/26 본문
        'body-sm': ['0.875rem', { lineHeight: '1.375rem', fontWeight: '400' }],                          // 14/22 보조
        caption: ['0.8125rem', { lineHeight: '1.25rem', fontWeight: '500' }],                            // 13/20 최소 크기
        'display-lg': ['3.5rem', { lineHeight: '4rem', fontWeight: '800', letterSpacing: '0.02em' }],   // 56/64 md 이상 유형 코드
      },
      borderRadius: {
        card: 'var(--radius-card)',
        control: 'var(--radius-control)',
      },
      spacing: {
        tap: '3rem', // 48px 최소 터치 영역
      },
      maxWidth: {
        app: '30rem', // 480px 모바일 우선 본문 폭
        report: '40rem', // 640px 리포트 읽기 폭
      },
      boxShadow: {
        card: '0 1px 2px rgb(11 19 43 / 0.06), 0 6px 20px rgb(11 19 43 / 0.06)',
      },
      transitionTimingFunction: {
        out: 'var(--ease-out)',
        'in-out': 'var(--ease-in-out)',
      },
      transitionDuration: {
        fast: '120ms',
        base: '220ms',
        slow: '600ms',
      },
      keyframes: {
        'slide-in-next': {
          from: { opacity: '0', transform: 'translateX(24px)' },
          to: { opacity: '1', transform: 'translateX(0)' },
        },
        'slide-in-prev': {
          from: { opacity: '0', transform: 'translateX(-24px)' },
          to: { opacity: '1', transform: 'translateX(0)' },
        },
        'fade-up': {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'reveal-pop': {
          '0%': { opacity: '0', transform: 'scale(0.9)' },
          '70%': { opacity: '1', transform: 'scale(1.03)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        'letter-flip': {
          from: { opacity: '0', transform: 'rotateX(90deg)' },
          to: { opacity: '1', transform: 'rotateX(0)' },
        },
        marquee: {
          from: { transform: 'translateX(0)' },
          to: { transform: 'translateX(-50%)' },
        },
        press: {
          '0%, 100%': { transform: 'scale(1)' },
          '50%': { transform: 'scale(0.98)' },
        },
      },
      animation: {
        'slide-in-next': 'slide-in-next 220ms var(--ease-out) both',
        'slide-in-prev': 'slide-in-prev 220ms var(--ease-out) both',
        'fade-up': 'fade-up 200ms var(--ease-out) both',
        'reveal-pop': 'reveal-pop 360ms var(--ease-out) both',
        'letter-flip': 'letter-flip 180ms var(--ease-out) both',
        press: 'press 120ms var(--ease-out)',
      },
    },
  },
  plugins: [],
};

export default config;
