import 'server-only';
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { hmacSecret } from './env';

/** IP·이메일 등 식별자를 원문 대신 저장하기 위한 HMAC-SHA256(64자 hex) */
export function hashKey(purpose: string, value: string): string {
  return createHmac('sha256', hmacSecret()).update(`${purpose}:${value.trim().toLowerCase()}`).digest('hex');
}

/** 수신거부 링크용 서명 토큰: base64url(leadId).서명 */
export function signToken(purpose: string, payload: string): string {
  const body = Buffer.from(payload).toString('base64url');
  const sig = createHmac('sha256', hmacSecret()).update(`${purpose}:${body}`).digest('base64url');
  return `${body}.${sig}`;
}

export function verifyToken(purpose: string, token: string): string | null {
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;
  const expected = createHmac('sha256', hmacSecret()).update(`${purpose}:${body}`).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  return Buffer.from(body, 'base64url').toString();
}

/** 고정 길이 해시로 비교해 길이·내용 모두 시간차로 새지 않게 한다 */
export function safeEqual(given: string, expected: string): boolean {
  const a = createHash('sha256').update(given).digest();
  const b = createHash('sha256').update(expected).digest();
  return timingSafeEqual(a, b);
}
