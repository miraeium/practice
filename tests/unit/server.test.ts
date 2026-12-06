import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { hashKey, signToken, verifyToken } from '@/lib/server/crypto';
import { hitRateLimit, resetMemoryRateLimit } from '@/lib/server/rate-limit';
import { clientIp } from '@/lib/server/request';
import { sendReportSchema } from '@/lib/schemas';
import { POST as submit } from '@/app/api/submit/route';
import { POST as sendReport } from '@/app/api/send-report/route';
import { getStore } from '@/lib/server/store';
import { content } from '@/lib/content';
import { resetEnvCache } from '@/lib/server/env';

const json = (body: unknown, ip = '203.0.113.7') =>
  new Request('http://localhost/api', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': `${ip}, 10.0.0.1` },
    body: JSON.stringify(body),
  });

const allA = Object.fromEntries(content.questions.questions.map((q) => [q.id, 'A']));
const validReport = (publicId: string, email = 'money@example.com') => ({
  publicId,
  name: '김머니',
  email,
  ageConfirmed: true,
  consentPrivacy: true,
  consentMarketing: false,
  turnstileToken: 'XXXX.DUMMY.TOKEN',
});

beforeEach(() => {
  resetMemoryRateLimit();
  // 실제 키가 설정된 상황을 흉내 내 siteverify 호출 경로를 테스트
  vi.stubEnv('TURNSTILE_SECRET_KEY', 'test-secret-value-1234');
  resetEnvCache();
  // Turnstile 검증 서버 응답을 모의(네트워크 사용 안 함)
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ success: true }), { status: 200 })));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  resetEnvCache();
});

describe('보안 유틸', () => {
  it('식별자는 64자 해시로만 다루고, 용도가 다르면 해시도 다르다', () => {
    expect(hashKey('report_ip', '1.2.3.4')).toMatch(/^[0-9a-f]{64}$/);
    expect(hashKey('report_ip', '1.2.3.4')).not.toBe(hashKey('submit_ip', '1.2.3.4'));
    expect(hashKey('x', ' A@B.com ')).toBe(hashKey('x', 'a@b.com'));
  });
  it('서명 토큰은 위조를 거부한다', () => {
    const t = signToken('unsub', 'lead-123');
    expect(verifyToken('unsub', t)).toBe('lead-123');
    expect(verifyToken('other', t)).toBeNull();
    expect(verifyToken('unsub', t.replace(/.$/, (c) => (c === 'A' ? 'B' : 'A')))).toBeNull();
  });
  it('IP는 x-forwarded-for 첫 값', () => {
    expect(clientIp(json({}, '198.51.100.9'))).toBe('198.51.100.9');
  });
  it('요청 횟수 제한: 리포트 IP 시간당 5회', async () => {
    for (let i = 0; i < 5; i++) expect(await hitRateLimit('report_ip', '9.9.9.9')).toBe(true);
    expect(await hitRateLimit('report_ip', '9.9.9.9')).toBe(false);
    expect(await hitRateLimit('report_ip', '8.8.8.8')).toBe(true);
  });
});

describe('입력 검증', () => {
  it('필수 동의가 없으면 거부, 이메일은 소문자로 정규화', () => {
    const ok = sendReportSchema.parse({ ...validReport('a'.repeat(21)), email: ' Money@Example.COM ' });
    expect(ok.email).toBe('money@example.com');
    expect(sendReportSchema.safeParse({ ...validReport('a'.repeat(21)), consentPrivacy: false }).success).toBe(false);
    expect(sendReportSchema.safeParse({ ...validReport('a'.repeat(21)), ageConfirmed: false }).success).toBe(false);
  });
});

describe('API 흐름 (메모리 저장소)', () => {
  it('제출 → 결과 저장, 리포트 신청 → 전문 공개', async () => {
    const res = await submit(json({ answers: allA, questionVersion: content.questions.version }));
    expect(res.status).toBe(201);
    const { publicId } = (await res.json()) as { publicId: string };
    expect(publicId).toMatch(/^[A-Za-z0-9_-]{21}$/);
    expect((await getStore().getResult(publicId))?.reportUnlocked).toBe(false);

    const r2 = await sendReport(json(validReport(publicId)));
    expect(r2.status).toBe(200);
    expect((await getStore().getResult(publicId))?.reportUnlocked).toBe(true);
  });

  it('부분 응답·옛 문항 버전은 거부', async () => {
    const partial = { ...allA };
    delete partial.q15;
    expect((await submit(json({ answers: partial, questionVersion: content.questions.version }))).status).toBe(400);
    expect((await submit(json({ answers: allA, questionVersion: '0.0.1' }))).status).toBe(409);
  });

  it('필드 오류는 필드별 메시지로 돌려준다', async () => {
    const res = await sendReport(json({ ...validReport('b'.repeat(21)), email: 'nope' }));
    expect(res.status).toBe(400);
    const body = (await res.json()) as { fieldErrors?: Record<string, string> };
    expect(body.fieldErrors?.email).toBeTruthy();
  });

  it('Turnstile 실패는 403, 없는 결과는 404', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ success: false }), { status: 200 })));
    expect((await sendReport(json(validReport('c'.repeat(21))))).status).toBe(403);
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ success: true }), { status: 200 })));
    expect((await sendReport(json(validReport('c'.repeat(21))))).status).toBe(404);
  });

  it('같은 이메일은 하루 3회까지', async () => {
    const codes: number[] = [];
    for (let i = 0; i < 4; i++) {
      const res = await sendReport(json(validReport('d'.repeat(21), 'limit@example.com'), `192.0.2.${i}`));
      codes.push(res.status);
    }
    expect(codes.slice(0, 3)).toEqual([404, 404, 404]); // 한도 안(결과 없음 404)
    expect(codes[3]).toBe(429);
  });
});

describe('Turnstile 개발 모드', () => {
  it('키가 없을 때는 개발용 토큰만 통과(운영에서는 env 검증이 키 누락을 막음)', async () => {
    vi.unstubAllEnvs();
    resetEnvCache();
    const { verifyTurnstile, DEV_TOKEN } = await import('@/lib/server/turnstile');
    expect(await verifyTurnstile(DEV_TOKEN, '1.1.1.1')).toBe(true);
    expect(await verifyTurnstile('anything-else', '1.1.1.1')).toBe(false);
  });
});

describe('테스트 링크 모드', () => {
  it('리포트 신청 API는 503으로 안내한다', async () => {
    vi.stubEnv('MONEYID_PREVIEW', '1');
    resetEnvCache();
    expect((await sendReport(json(validReport('e'.repeat(21))))).status).toBe(503);
  });
});

describe('휴대폰 번호 (D-20)', () => {
  it('하이픈·공백을 정리하고 형식을 검사한다', async () => {
    const { phoneSchema } = await import('@/lib/schemas');
    expect(phoneSchema.parse(' 010-1234-5678 ')).toBe('01012345678');
    expect(phoneSchema.safeParse('02-123-4567').success).toBe(false);
  });

  it('리포트 신청: 번호는 선택, 번호를 쓰면 목적이 하나 이상 필요', async () => {
    const res = await submit(json({ answers: allA, questionVersion: content.questions.version }));
    const { publicId } = (await res.json()) as { publicId: string };
    const noPurpose = await sendReport(json({ ...validReport(publicId, 'p1@example.com'), phone: '010-1111-2222' }));
    expect(noPurpose.status).toBe(400);
    expect(((await noPurpose.json()) as { fieldErrors?: { phone?: string } }).fieldErrors?.phone).toContain('목적');
    const ok = await sendReport(json({ ...validReport(publicId, 'p1@example.com'), phone: '010-1111-2222', consentConsult: true }, '192.0.2.50'));
    expect(ok.status).toBe(200);
  });

  it('테스트 링크 연락처 등록: 테스트 모드에서만 열리고, 번호와 목적이 필요', async () => {
    const { POST: contact } = await import('@/app/api/contact/route');
    const res = await submit(json({ answers: allA, questionVersion: content.questions.version }));
    const { publicId } = (await res.json()) as { publicId: string };
    const body = { publicId, name: '이저축', phone: '010-9876-5432', ageConfirmed: true, consentPrivacy: true, consentSmsNotice: true, turnstileToken: 'XXXX.DUMMY.TOKEN' };
    expect((await contact(json(body))).status).toBe(404); // 정식 모드
    vi.stubEnv('MONEYID_PREVIEW', '1');
    resetEnvCache();
    expect((await contact(json({ ...body, consentSmsNotice: false }))).status).toBe(400);
    expect((await contact(json(body))).status).toBe(200);
    expect((await getStore().getResult(publicId))?.reportUnlocked).toBe(true);
  });
});

describe('환경변수 이름', () => {
  it('머니ID 전용 Supabase 이름이 옛 전용 이름·자동 연동 이름보다 우선한다', async () => {
    vi.stubEnv('SUPABASE_URL', 'https://auto.supabase.co');
    vi.stubEnv('MONEYCODE_SUPABASE_URL', 'https://legacy.supabase.co');
    vi.stubEnv('MONEYID_SUPABASE_URL', 'https://new.supabase.co');
    resetEnvCache();
    const { env } = await import('@/lib/server/env');
    expect(env().SUPABASE_URL).toBe('https://new.supabase.co');
  });

  it('전환 기간(D-29): 새 이름이 없으면 옛 이름(MONEYCODE_*)을 읽는다', async () => {
    vi.stubEnv('SUPABASE_URL', 'https://auto.supabase.co');
    vi.stubEnv('MONEYCODE_SUPABASE_URL', 'https://legacy.supabase.co');
    vi.stubEnv('MONEYCODE_PREVIEW', '1');
    resetEnvCache();
    const { env, isPreviewMode } = await import('@/lib/server/env');
    expect(env().SUPABASE_URL).toBe('https://legacy.supabase.co');
    expect(isPreviewMode()).toBe(true);
  });
});

describe('Google 시트 내보내기 (D-26)', () => {
  const get = async (auth?: string) => {
    const { GET } = await import('@/app/api/export/leads/route');
    const { NextRequest } = await import('next/server');
    return GET(new NextRequest('http://localhost/api/export/leads', { headers: auth ? { authorization: auth } : {} }));
  };
  const TOKEN = 'sheet-export-token-0123456789abcdef-XYZ';

  it('토큰이 설정되지 않으면 404', async () => {
    expect((await get(`Bearer ${TOKEN}`)).status).toBe(404);
  });

  it('토큰이 틀리거나 없으면 401, 맞으면 신청자 명단(연락처·동의) 반환', async () => {
    vi.stubEnv('SHEETS_EXPORT_TOKEN', TOKEN);
    resetEnvCache();
    expect((await get()).status).toBe(401);
    expect((await get('Bearer wrong-token')).status).toBe(401);
    const s = await submit(json({ answers: allA, questionVersion: content.questions.version }));
    const { publicId } = (await s.json()) as { publicId: string };
    const sr = await sendReport(json({ ...validReport(publicId, 'sheet@example.com'), phone: '010-1234-5678', consentConsult: true }, '203.0.113.99'));
    expect(sr.status).toBe(200);
    const res = await get(`Bearer ${TOKEN}`);
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    const body = (await res.json()) as { rows: { email: string | null; phone: string | null; consentConsult: boolean; typeCode: string }[] };
    const row = body.rows.find((r) => r.email === 'sheet@example.com');
    expect(row?.phone).toBe('01012345678');
    expect(row?.consentConsult).toBe(true);
    expect(row?.typeCode).toMatch(/^[CR][DV][LH][BO]-[GW]$/);
  });
});
