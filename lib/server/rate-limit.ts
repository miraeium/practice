import 'server-only';
import { hashKey } from './crypto';
import { isSupabaseEnabled } from './env';
import { supabaseAdmin } from './supabase';

export type Bucket = 'submit_ip' | 'report_ip' | 'report_email' | 'contact_ip' | 'contact_phone';

/** 한도 (implementation-plan.md §3) */
export const LIMITS: Record<Bucket, { limit: number; windowMs: number; interval: string }> = {
  submit_ip: { limit: 30, windowMs: 3_600_000, interval: '1 hour' },
  report_ip: { limit: 5, windowMs: 3_600_000, interval: '1 hour' },
  report_email: { limit: 3, windowMs: 86_400_000, interval: '1 day' },
  contact_ip: { limit: 5, windowMs: 3_600_000, interval: '1 hour' },
  contact_phone: { limit: 3, windowMs: 86_400_000, interval: '1 day' },
};

const memory = new Map<string, number[]>();

/** true = 허용(기록됨), false = 한도 초과 */
export async function hitRateLimit(bucket: Bucket, rawKey: string): Promise<boolean> {
  const keyHash = hashKey(bucket, rawKey);
  const { limit, windowMs, interval } = LIMITS[bucket];
  if (isSupabaseEnabled()) {
    const { data, error } = await supabaseAdmin().rpc('hit_rate_limit', {
      p_bucket: bucket,
      p_key_hash: keyHash,
      p_limit: limit,
      p_window: interval,
    });
    if (error) throw new Error(`rate limit 확인 실패: ${error.message}`);
    return data === true;
  }
  const now = Date.now();
  const key = `${bucket}:${keyHash}`;
  const recent = (memory.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) {
    memory.set(key, recent);
    return false;
  }
  recent.push(now);
  memory.set(key, recent);
  return true;
}

export function resetMemoryRateLimit() {
  memory.clear();
}
