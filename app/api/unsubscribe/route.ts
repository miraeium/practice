import { NextResponse } from 'next/server';
import { verifyToken } from '@/lib/server/crypto';
import { getStore } from '@/lib/server/store';

/**
 * 원클릭 수신거부(RFC 8058): 메일 클라이언트가 List-Unsubscribe-Post로 호출한다.
 * 토큰은 리드 ID의 HMAC 서명(이메일 원문을 담지 않음).
 */
export async function POST(request: Request) {
  const token = new URL(request.url).searchParams.get('t') ?? '';
  const leadId = verifyToken('unsub-email', token);
  if (!leadId) return NextResponse.json({ error: '유효하지 않은 링크예요' }, { status: 400 });
  try {
    await getStore().unsubscribe(leadId, 'email');
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('unsubscribe failed', error);
    return NextResponse.json({ error: '잠시 후 다시 시도해 주세요' }, { status: 500 });
  }
}
