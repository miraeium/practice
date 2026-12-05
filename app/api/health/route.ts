import { NextResponse } from 'next/server';
import { env, isPreviewMode, isSupabaseEnabled, MissingEnvError } from '@/lib/server/env';
import { supabaseAdmin } from '@/lib/server/supabase';

export const dynamic = 'force-dynamic';

type Check = 'ok' | 'missing' | 'tables_missing' | 'function_missing' | 'key_invalid' | 'error';

/**
 * 배포 상태 점검(비밀값·개인정보는 절대 응답하지 않음): 환경변수 준비 여부와 DB 표·함수 존재 여부만 알려 준다.
 */
export async function GET() {
  let envCheck: Check = 'ok';
  let missingNames: string[] = [];
  try {
    env();
  } catch (e) {
    envCheck = 'missing';
    if (e instanceof MissingEnvError) missingNames = e.names; // 변수 '이름'만, 값은 응답하지 않음
  }
  let db: Check = 'missing';
  let fn: Check = 'missing';
  if (envCheck === 'ok' && isSupabaseEnabled()) {
    const client = supabaseAdmin();
    const { error } = await client.from('responses').select('id', { head: true, count: 'exact' }).limit(1);
    if (!error) db = 'ok';
    else if (error.code === 'PGRST205' || error.code === '42P01') db = 'tables_missing';
    else if (/api key|jwt|unauthorized|invalid/i.test(`${error.message} ${error.code}`)) db = 'key_invalid';
    else db = 'error';
    if (db === 'ok') {
      // 존재하지 않는 버킷 이름 → 함수가 있으면 제약 위반(23514), 없으면 PGRST202
      const r = await client.rpc('hit_rate_limit', { p_bucket: 'health', p_key_hash: '0'.repeat(64), p_limit: 1, p_window: '1 second' });
      fn = !r.error || r.error.code === '23514' ? 'ok' : r.error.code === 'PGRST202' ? 'function_missing' : 'error';
    }
  }
  return NextResponse.json({
    env: envCheck,
    ...(missingNames.length ? { missingEnv: missingNames } : {}),
    preview: envCheck === 'ok' ? isPreviewMode() : null,
    db,
    functions: fn,
    // Google 시트 동기화 토큰 설정 여부만(값은 응답하지 않음)
    sheetsExport: envCheck === 'ok' ? Boolean(env().SHEETS_EXPORT_TOKEN) : null,
  });
}
