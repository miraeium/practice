import 'server-only';
import type { LinkedLead } from './store';

/** 6-4에서 React Email + Resend + 재시도로 교체되는 자리. 지금은 발송하지 않고 성공으로 처리 */
export interface ReportMailInput {
  lead: LinkedLead;
  name: string;
  email: string;
  publicId: string;
}

export async function sendReportMail(input: ReportMailInput): Promise<{ ok: boolean }> {
  console.info(`[mailer:6-3 stub] 리포트 메일 발송 생략 → ${input.publicId}`);
  return { ok: true };
}
