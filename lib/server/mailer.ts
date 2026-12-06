import 'server-only';
import { render } from '@react-email/components';
import { Resend } from 'resend';
import ReportEmail from '../../emails/ReportEmail';
import { OPERATOR } from '../copy';
import { signToken } from './crypto';
import { env } from './env';
import { subjectFor } from './marketing';
import type { ResultView } from './result-view';
import { getStore, type LinkedLead } from './store';

export interface ReportMailInput {
  lead: LinkedLead;
  name: string;
  email: string;
  view: ResultView;
}

/** 지수 백오프 대기(ms): 1차 실패 후 0.5s, 2차 2s, 3차 8s → 최대 3회 재시도(총 4회 시도) */
export const RETRY_DELAYS = [500, 2000, 8000] as const;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function siteUrl(): string {
  return (env().NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '');
}

export function unsubscribeUrl(leadId: string): string {
  return `${siteUrl()}/unsubscribe?t=${encodeURIComponent(signToken('unsub-email', leadId))}`;
}

export async function buildReportEmail(input: Omit<ReportMailInput, 'lead'> & { leadId: string }) {
  const v = input.view;
  const LABEL = { clear: '뚜렷함', slight: '살짝', balanced: '비슷함' } as const;
  const html = await render(
    ReportEmail({
      name: input.name,
      typeCode: v.typeCode,
      nickname: v.nickname,
      catchphrase: v.catchphrase,
      axes: v.axes.map((a) => {
        const s = v.axisScores[a.id];
        const winner = s.pole === a.poles.first.code ? a.poles.first : a.poles.second;
        return { first: a.poles.first.label, second: a.poles.second.label, winner: winner.label, strength: s.strength, label: LABEL[s.label] };
      }),
      blocks: v.blocks,
      reportUrl: `${siteUrl()}/result/${v.publicId}?report=full`,
      unsubscribeUrl: unsubscribeUrl(input.leadId),
      operator: OPERATOR,
    }),
  );
  const subject = subjectFor('report', `${input.name}님의 머니ID 리포트: ${v.typeCode} ${v.nickname}`);
  return { html, subject };
}

/** 리포트 메일 발송: 실패 시 3회 지수 백오프, 모든 시도를 email_logs에 기록 */
export async function sendReportMail(input: ReportMailInput): Promise<{ ok: boolean }> {
  const store = getStore();
  const { RESEND_API_KEY, MAIL_FROM } = env();
  const base = { leadId: input.lead.leadId, responseId: input.lead.responseId, kind: 'report' as const };

  if (!RESEND_API_KEY || !MAIL_FROM) {
    // 로컬 개발·테스트 모드: 발송하지 않고 기록만
    await store.logEmail({ ...base, attempt: 1, status: 'skipped', providerMessageId: null, error: 'mail not configured' });
    return { ok: true };
  }

  const { html, subject } = await buildReportEmail({ name: input.name, email: input.email, view: input.view, leadId: input.lead.leadId });
  const unsub = unsubscribeUrl(input.lead.leadId);
  const resend = new Resend(RESEND_API_KEY);
  // 같은 결과·같은 주소에 대한 중복 발송 방지(Resend는 24시간 동안 같은 키를 한 번만 처리)
  const idempotencyKey = `report-${input.lead.responseId}-${input.lead.leadId}`;

  for (let attempt = 1; attempt <= RETRY_DELAYS.length + 1; attempt++) {
    try {
      const { data, error } = await resend.emails.send(
        {
          from: MAIL_FROM,
          to: input.email,
          subject,
          html,
          headers: {
            'List-Unsubscribe': `<${unsub}>`,
            'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
          },
        },
        { idempotencyKey },
      );
      if (error) throw new Error(`${error.name}: ${error.message}`);
      await store.logEmail({ ...base, attempt, status: 'sent', providerMessageId: data?.id ?? null, error: null });
      return { ok: true };
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      await store.logEmail({ ...base, attempt, status: 'failed', providerMessageId: null, error: message });
      const delay = RETRY_DELAYS[attempt - 1];
      if (delay === undefined) break;
      await sleep(delay);
    }
  }
  return { ok: false };
}
