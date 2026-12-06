import 'server-only';
import { z } from 'zod';

/**
 * 서버 환경변수 — 비밀키는 이 모듈에서만 읽는다(CLAUDE.md §3-4).
 * 운영(production)에서는 전부 필수, 로컬 개발·테스트에서는 비어 있으면 메모리 저장소·모의 발송으로 동작.
 */
const schema = z.object({
  /** 머니ID 전용 이름(우선). Vercel의 Supabase 자동 연동 값(SUPABASE_*)과 부딪히지 않게 함 */
  MONEYID_SUPABASE_URL: z.url().optional(),
  MONEYID_SUPABASE_SERVICE_ROLE_KEY: z.string().min(20).optional(),
  /** 옛 이름(D-29 전환 기간에만 읽음 — Vercel에서 지운 뒤 이 두 줄과 아래 LEGACY 처리 삭제) */
  MONEYCODE_SUPABASE_URL: z.url().optional(),
  MONEYCODE_SUPABASE_SERVICE_ROLE_KEY: z.string().min(20).optional(),
  SUPABASE_URL: z.url().optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(20).optional(),
  RESEND_API_KEY: z.string().min(10).optional(),
  TURNSTILE_SECRET_KEY: z.string().min(10).optional(),
  APP_HMAC_SECRET: z.string().min(32).optional(),
  MAIL_FROM: z.string().min(3).optional(),
  NEXT_PUBLIC_SITE_URL: z.url().optional(),
  MONEYID_STORE: z.enum(['memory', 'supabase']).optional(),
  /** '1' = 테스트 링크 모드: 이메일·Turnstile 없이 운영. 리포트 전문을 이메일 없이 공개 */
  MONEYID_PREVIEW: z.enum(['1', '0']).optional(),
  MONEYCODE_STORE: z.enum(['memory', 'supabase']).optional(),
  MONEYCODE_PREVIEW: z.enum(['1', '0']).optional(),
  /** Google 시트 자동 동기화 전용 읽기 토큰(D-26). 없으면 내보내기 주소는 404 */
  SHEETS_EXPORT_TOKEN: z.string().min(32).optional(),
});

type RawEnv = z.infer<typeof schema>;
/** 새 이름(MONEYID_*)을 우선하고, 없으면 옛 이름(MONEYCODE_*)을 읽어 정리한 값 */
export type ServerEnv = Omit<RawEnv, 'MONEYID_STORE' | 'MONEYID_PREVIEW' | 'MONEYCODE_STORE' | 'MONEYCODE_PREVIEW'> & {
  STORE?: RawEnv['MONEYID_STORE'];
  PREVIEW?: RawEnv['MONEYID_PREVIEW'];
};

let cached: ServerEnv | null = null;

/** 운영 필수값 누락 — 이름만 담는다(값은 절대 담지 않음) */
export class MissingEnvError extends Error {
  constructor(public readonly names: string[]) {
    super(`운영 환경변수 누락: ${names.join(', ')}`);
    this.name = 'MissingEnvError';
  }
}

export function env(): ServerEnv {
  if (cached) return cached;
  const raw = schema.parse(process.env);
  const { MONEYID_STORE, MONEYID_PREVIEW, MONEYCODE_STORE, MONEYCODE_PREVIEW, ...rest } = raw;
  // 전용 이름 → 옛 전용 이름 → Supabase 자동 연동 이름 순
  const parsed: ServerEnv = {
    ...rest,
    SUPABASE_URL: raw.MONEYID_SUPABASE_URL ?? raw.MONEYCODE_SUPABASE_URL ?? raw.SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY: raw.MONEYID_SUPABASE_SERVICE_ROLE_KEY ?? raw.MONEYCODE_SUPABASE_SERVICE_ROLE_KEY ?? raw.SUPABASE_SERVICE_ROLE_KEY,
    STORE: MONEYID_STORE ?? MONEYCODE_STORE,
    PREVIEW: MONEYID_PREVIEW ?? MONEYCODE_PREVIEW,
  };
  if (process.env.NODE_ENV === 'production' && parsed.STORE !== 'memory') {
    // 테스트 링크도 연락처를 받으므로 봇 방지(Turnstile)는 항상 필수(D-21)
    const base = ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'APP_HMAC_SECRET', 'NEXT_PUBLIC_SITE_URL', 'TURNSTILE_SECRET_KEY'] as const;
    const mail = ['RESEND_API_KEY', 'MAIL_FROM'] as const;
    const required = parsed.PREVIEW === '1' ? [...base] : [...base, ...mail];
    const missing = required.filter((k) => !parsed[k]);
    if (missing.length) throw new MissingEnvError(missing);
  }
  cached = parsed;
  return parsed;
}

/** 로컬 개발 전용 HMAC 키(운영에서는 env() 검증으로 반드시 실제 값 사용) */
export function hmacSecret(): string {
  return env().APP_HMAC_SECRET ?? 'local-dev-only-hmac-secret-not-for-production';
}

export function isSupabaseEnabled(): boolean {
  const e = env();
  if (e.STORE === 'memory') return false;
  return Boolean(e.SUPABASE_URL && e.SUPABASE_SERVICE_ROLE_KEY);
}

/** 테스트 링크 모드(시범 응답 단계) */
export function isPreviewMode(): boolean {
  return env().PREVIEW === '1';
}

/** 테스트용: 캐시 초기화 */
export function resetEnvCache() {
  cached = null;
}
