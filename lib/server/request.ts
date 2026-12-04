import 'server-only';

/** 클라이언트 IP: Vercel은 x-forwarded-for 첫 값을 실제 IP로 채운다. 없으면 'unknown' */
export function clientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  return forwarded || request.headers.get('x-real-ip')?.trim() || 'unknown';
}
