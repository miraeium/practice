import { NextResponse, type NextRequest } from 'next/server';
import { env } from '@/lib/server/env';
import { safeEqual } from '@/lib/server/crypto';
import { getStore } from '@/lib/server/store';

export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' };

/**
 * Google 시트 자동 동기화용 신청자 명단 (D-26)
 * - 읽기 전용. `Authorization: Bearer <SHEETS_EXPORT_TOKEN>` 이 맞을 때만 응답
 * - 토큰이 설정되지 않은 배포에서는 주소 자체가 없는 것처럼 404
 * - Supabase 비밀키는 Google로 보내지 않는다(이 서버가 대신 조회)
 */
export async function GET(req: NextRequest) {
  const token = env().SHEETS_EXPORT_TOKEN;
  if (!token) return NextResponse.json({ error: 'not_found' }, { status: 404, headers: NO_STORE });
  const header = req.headers.get('authorization') ?? '';
  const given = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!given || !safeEqual(given, token)) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401, headers: NO_STORE });
  }
  const rows = await getStore().listLeads();
  return NextResponse.json({ generatedAt: new Date().toISOString(), count: rows.length, rows }, { headers: NO_STORE });
}
