import { NextResponse } from 'next/server';
import { CONSENT_VERSION } from '@/lib/copy';
import { sendReportSchema } from '@/lib/schemas';
import { sendReportMail } from '@/lib/server/mailer';
import { hitRateLimit } from '@/lib/server/rate-limit';
import { clientIp } from '@/lib/server/request';
import { ContactConflictError, getStore } from '@/lib/server/store';
import { isPreviewMode } from '@/lib/server/env';
import { verifyTurnstile } from '@/lib/server/turnstile';
import { buildResultView } from '@/lib/server/result-view';

type FieldKey = 'name' | 'email' | 'phone' | 'ageConfirmed' | 'consentPrivacy';
const FIELDS: readonly FieldKey[] = ['name', 'email', 'phone', 'ageConfirmed', 'consentPrivacy'];

const fail = (status: number, error: string, fieldErrors?: Partial<Record<FieldKey, string>>) =>
  NextResponse.json({ error, ...(fieldErrors ? { fieldErrors } : {}) }, { status });

/**
 * 리포트 신청: ① 검증 ② Turnstile ③ 요청 횟수 제한 ④ 리드 upsert(동의 시각) ⑤ 결과 연결 ⑥ 메일 발송
 * (docs/implementation-plan.md §3)
 */
export const maxDuration = 30; // 재시도(최대 약 10.5초) 여유

export async function POST(request: Request) {
  if (isPreviewMode()) return fail(503, '테스트 버전에서는 이메일 리포트를 아직 보내지 않아요');
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail(400, '요청 형식이 올바르지 않아요');
  }

  const parsed = sendReportSchema.safeParse(body);
  if (!parsed.success) {
    const fieldErrors: Partial<Record<FieldKey, string>> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (typeof key === 'string' && (FIELDS as readonly string[]).includes(key) && !fieldErrors[key as FieldKey]) {
        fieldErrors[key as FieldKey] = issue.message;
      }
    }
    return Object.keys(fieldErrors).length
      ? fail(400, '입력 내용을 확인해 주세요', fieldErrors)
      : fail(400, '요청 형식이 올바르지 않아요');
  }
  const input = parsed.data;
  const ip = clientIp(request);

  try {
    if (!(await verifyTurnstile(input.turnstileToken, ip))) {
      return fail(403, '자동 입력 방지 확인에 실패했어요. 페이지를 새로고침한 뒤 다시 시도해 주세요');
    }
    if (!(await hitRateLimit('report_ip', ip))) {
      return fail(429, '요청이 많아요. 1시간 뒤 다시 시도해 주세요');
    }
    if (!(await hitRateLimit('report_email', input.email))) {
      return fail(429, '이 이메일로는 오늘 더 신청할 수 없어요. 내일 다시 시도해 주세요');
    }

    const store = getStore();
    const result = await store.getResult(input.publicId);
    if (!result) return fail(404, '결과를 찾을 수 없어요. 다시 진단해 주세요');

    const lead = await store.upsertLeadAndLink({
      publicId: input.publicId,
      name: input.name,
      email: input.email,
      phone: input.phone,
      consentMarketing: input.consentMarketing,
      consentConsult: input.consentConsult,
      consentSmsNotice: input.consentSmsNotice,
      consentSmsMarketing: input.consentSmsMarketing,
      consentVersion: CONSENT_VERSION,
      utmSource: result.utmSource,
    });
    if (!lead) return fail(404, '결과를 찾을 수 없어요. 다시 진단해 주세요');

    const mail = await sendReportMail({ lead, name: input.name, email: input.email, view: buildResultView({ ...result, reportUnlocked: true }) });
    if (!mail.ok) {
      return fail(502, '메일을 보내지 못했어요. 화면의 리포트는 지금 바로 볼 수 있고, 메일은 잠시 후 다시 신청해 주세요');
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof ContactConflictError) {
      return fail(409, '입력한 이메일과 휴대폰 번호가 서로 다른 신청에 이미 등록돼 있어요', {
        phone: '이 번호는 다른 이메일로 이미 등록돼 있어요. 번호를 비우거나 확인해 주세요',
      });
    }
    console.error('send-report failed', error);
    return fail(500, '잠시 후 다시 시도해 주세요');
  }
}
