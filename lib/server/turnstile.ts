import 'server-only';
import { env } from './env';

/** 로컬 개발용 토큰(위젯 키가 없을 때 클라이언트가 보냄) */
export const DEV_TOKEN = 'dev-turnstile-bypass';
const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

export async function verifyTurnstile(token: string, ip: string): Promise<boolean> {
  const configured = env().TURNSTILE_SECRET_KEY;
  if (!configured) {
    // 로컬 개발: 키가 없으면 Cloudflare 테스트 키와 같은 '항상 통과'. 운영은 env()가 키 누락을 막는다.
    return process.env.NODE_ENV !== 'production' && token === DEV_TOKEN;
  }
  const secret = configured;
  const body = new URLSearchParams({ secret, response: token });
  if (ip !== 'unknown') body.set('remoteip', ip);
  try {
    const res = await fetch(VERIFY_URL, { method: 'POST', body, signal: AbortSignal.timeout(5000) });
    if (!res.ok) return false;
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    return false;
  }
}
