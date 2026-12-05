import 'server-only';

/** 광고성 메일 규칙 (decisions.md G절, 정보통신망법) */
export function subjectFor(kind: 'report' | 'marketing', subject: string): string {
  return kind === 'marketing' && !subject.startsWith('(광고)') ? `(광고) ${subject}` : subject;
}

/** 한국 시각 21:00~08:00은 광고성 정보 전송 금지(별도 야간 동의를 받지 않으므로) */
export function isQuietHours(now: Date = new Date()): boolean {
  const kstHour = (now.getUTCHours() + 9) % 24;
  return kstHour >= 21 || kstHour < 8;
}
