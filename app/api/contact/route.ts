import { NextResponse } from 'next/server';
import { CONSENT_VERSION } from '@/lib/copy';
import { contactSchema } from '@/lib/schemas';
import { isPreviewMode } from '@/lib/server/env';
import { hitRateLimit } from '@/lib/server/rate-limit';
import { clientIp } from '@/lib/server/request';
import { ContactConflictError, getStore } from '@/lib/server/store';
import { verifyTurnstile } from '@/lib/server/turnstile';

type FieldKey = 'name' | 'phone' | 'ageConfirmed' | 'consentPrivacy';
const FIELDS: readonly FieldKey[] = ['name', 'phone', 'ageConfirmed', 'consentPrivacy'];
const fail = (status: number, error: string, fieldErrors?: Partial<Record<FieldKey, string>>) =>
  NextResponse.json({ error, ...(fieldErrors ? { fieldErrors } : {}) }, { status });

/**
 * 테스트 링크 전용(D-20): 이메일 없이 이름·휴대폰 번호·목적별 동의 등록.
 * 정식 버전에서는 이메일 신청 화면의 선택 항목으로 받으므로 이 경로는 닫힌다(404).
 */
export async function POST(request: Request) {
  if (!isPreviewMode()) return fail(404, '찾을 수 없어요');
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail(400, '요청 형식이 올바르지 않아요');
  }
  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    const fieldErrors: Partial<Record<FieldKey, string>> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (typeof key === 'string' && (FIELDS as readonly string[]).includes(key) && !fieldErrors[key as FieldKey]) {
        fieldErrors[key as FieldKey] = issue.message;
      }
    }
    return fail(400, '입력 내용을 확인해 주세요', fieldErrors);
  }
  const input = parsed.data;
  const ip = clientIp(request);
  try {
    if (!(await verifyTurnstile(input.turnstileToken, ip))) {
      return fail(403, '자동 입력 방지 확인에 실패했어요. 페이지를 새로고침한 뒤 다시 시도해 주세요');
    }
    if (!(await hitRateLimit('contact_ip', ip))) return fail(429, '요청이 많아요. 1시간 뒤 다시 시도해 주세요');
    if (!(await hitRateLimit('contact_phone', input.phone))) return fail(429, '이 번호로는 오늘 더 신청할 수 없어요');
    const store = getStore();
    const result = await store.getResult(input.publicId);
    if (!result) return fail(404, '결과를 찾을 수 없어요. 다시 진단해 주세요');
    const lead = await store.upsertLeadAndLink({
      publicId: input.publicId,
      name: input.name,
      email: null,
      phone: input.phone,
      consentMarketing: false,
      consentConsult: input.consentConsult,
      consentSmsNotice: input.consentSmsNotice,
      consentSmsMarketing: input.consentSmsMarketing,
      consentVersion: CONSENT_VERSION,
      utmSource: result.utmSource,
    });
    if (!lead) return fail(404, '결과를 찾을 수 없어요. 다시 진단해 주세요');
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof ContactConflictError) return fail(409, '이미 등록된 번호예요');
    console.error('contact failed', error);
    return fail(500, '잠시 후 다시 시도해 주세요');
  }
}
