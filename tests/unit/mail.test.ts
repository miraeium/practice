import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const sendMock = vi.fn();
vi.mock('resend', () => ({
  Resend: class {
    emails = { send: sendMock };
  },
}));

import { isQuietHours, subjectFor } from '@/lib/server/marketing';
import { buildReportEmail, sendReportMail, RETRY_DELAYS } from '@/lib/server/mailer';
import { buildResultView } from '@/lib/server/result-view';
import { resetEnvCache } from '@/lib/server/env';
import { memoryEmailLogs } from '@/lib/server/store';
import { content } from '@/lib/content';
import { score } from '@/lib/scoring';
import { verifyToken } from '@/lib/server/crypto';

const answers = Object.fromEntries(content.questions.questions.map((q, i) => [q.id, i % 2 ? 'A' : 'B'])) as Record<string, 'A' | 'B'>;
const r = score(content.questions, answers);
const view = buildResultView({
  id: 'resp-1',
  publicId: 'AAAAAAAAAAAAAAAAAAAA1',
  answers,
  typeCode: r.typeCode,
  axisScores: r.axisScores,
  questionVersion: content.questions.version,
  utmSource: null,
  reportUnlocked: true,
  createdAt: new Date().toISOString(),
});
const lead = { leadId: 'lead-1', responseId: 'resp-1', typeCode: r.typeCode };

beforeEach(() => {
  sendMock.mockReset();
  memoryEmailLogs().length = 0;
  vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://moneycode.example.com');
  resetEnvCache();
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
  resetEnvCache();
});

describe('광고 규칙', () => {
  it('마케팅 메일만 제목 앞에 (광고)', () => {
    expect(subjectFor('marketing', '새 강의 안내')).toBe('(광고) 새 강의 안내');
    expect(subjectFor('marketing', '(광고) 이미 표기')).toBe('(광고) 이미 표기');
    expect(subjectFor('report', '리포트')).toBe('리포트');
  });
  it('한국 시각 21시~08시는 발송 금지 시간', () => {
    expect(isQuietHours(new Date('2026-12-05T12:30:00Z'))).toBe(true); // KST 21:30
    expect(isQuietHours(new Date('2026-12-05T22:59:00Z'))).toBe(true); // KST 07:59
    expect(isQuietHours(new Date('2026-12-05T23:00:00Z'))).toBe(false); // KST 08:00
    expect(isQuietHours(new Date('2026-12-05T03:00:00Z'))).toBe(false); // KST 12:00
  });
});

describe('리포트 메일 HTML', () => {
  it('table 레이아웃(flex/grid 없음), 9블록·면책·수신거부·웹 링크 포함, 제목에 (광고) 없음', async () => {
    const { html, subject } = await buildReportEmail({ name: '김머니', email: 'm@example.com', view, leadId: 'lead-1' });
    expect(html).not.toMatch(/display:\s*(flex|grid)/);
    expect(html).toContain('<table');
    const esc = (s: string) => s.replace(/'/g, '&#x27;');
    for (const b of view.blocks) expect(html).toContain(esc(b.title));
    expect(html).toContain('투자 권유나 특정 금융상품 추천이 아닙니다');
    expect(html).toContain('/result/AAAAAAAAAAAAAAAAAAAA1?report=full');
    const token = decodeURIComponent(html.match(/unsubscribe\?t=([^"&]+)/)?.[1] ?? '');
    expect(verifyToken('unsub-email', token)).toBe('lead-1');
    expect(html).not.toMatch(/\{\{|⟪|⟫/);
    expect(subject).toContain(view.typeCode);
    expect(subject.startsWith('(광고)')).toBe(false);
  });
});

describe('발송과 재시도', () => {
  it('설정이 없으면 보내지 않고 skipped로 기록', async () => {
    expect((await sendReportMail({ lead, name: '김머니', email: 'm@example.com', view })).ok).toBe(true);
    expect(sendMock).not.toHaveBeenCalled();
    expect(memoryEmailLogs()[0]?.status).toBe('skipped');
  });

  it('실패하면 지수 백오프로 재시도하고 모든 시도를 기록', async () => {
    vi.stubEnv('RESEND_API_KEY', 're_test_key_value');
    vi.stubEnv('MAIL_FROM', '머니ID <report@moneycode.example.com>');
    resetEnvCache();
    vi.useFakeTimers();
    sendMock
      .mockResolvedValueOnce({ data: null, error: { name: 'rate_limit', message: 'slow down' } })
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValueOnce({ data: { id: 'msg_123' }, error: null });
    const p = sendReportMail({ lead, name: '김머니', email: 'm@example.com', view });
    await vi.advanceTimersByTimeAsync(RETRY_DELAYS[0] + RETRY_DELAYS[1] + 10);
    expect((await p).ok).toBe(true);
    expect(memoryEmailLogs().map((l) => [l.attempt, l.status])).toEqual([
      [1, 'failed'],
      [2, 'failed'],
      [3, 'sent'],
    ]);
    const [payload, options] = sendMock.mock.calls[0] as [{ headers: Record<string, string>; subject: string }, { idempotencyKey: string }];
    expect(payload.headers['List-Unsubscribe-Post']).toBe('List-Unsubscribe=One-Click');
    expect(payload.headers['List-Unsubscribe']).toMatch(/^<https:\/\/moneycode\.example\.com\/unsubscribe\?t=/);
    expect(options.idempotencyKey).toBe('report-resp-1-lead-1');
  });

  it('4번 모두 실패하면 ok=false, 기록 4건', async () => {
    vi.stubEnv('RESEND_API_KEY', 're_test_key_value');
    vi.stubEnv('MAIL_FROM', 'report@moneycode.example.com');
    resetEnvCache();
    vi.useFakeTimers();
    sendMock.mockRejectedValue(new Error('down'));
    const p = sendReportMail({ lead, name: '김머니', email: 'm@example.com', view });
    await vi.advanceTimersByTimeAsync(RETRY_DELAYS.reduce((a, b) => a + b, 0) + 10);
    expect((await p).ok).toBe(false);
    expect(memoryEmailLogs()).toHaveLength(4);
    expect(memoryEmailLogs().every((l) => l.status === 'failed')).toBe(true);
  });
});
