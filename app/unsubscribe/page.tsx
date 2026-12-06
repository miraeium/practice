import type { Metadata } from 'next';
import Link from 'next/link';
import { verifyToken } from '@/lib/server/crypto';
import { getStore } from '@/lib/server/store';
import { OPERATOR } from '@/lib/copy';

export const metadata: Metadata = { title: '수신거부', robots: { index: false } };
export const dynamic = 'force-dynamic';

type Props = { searchParams: Promise<{ t?: string; done?: string }> };

async function unsubscribe(formData: FormData) {
  'use server';
  const token = String(formData.get('t') ?? '');
  const leadId = verifyToken('unsub-email', token);
  if (!leadId) return;
  await getStore().unsubscribe(leadId, 'email');
  const { redirect } = await import('next/navigation');
  redirect(`/unsubscribe?t=${encodeURIComponent(token)}&done=1`);
}

/** 수신거부 확인 화면: 링크를 여는 것만으로는 처리하지 않고(메일 보안 검사기 자동 클릭 방지) 버튼으로 확정 */
export default async function UnsubscribePage({ searchParams }: Props) {
  const { t = '', done } = await searchParams;
  const valid = Boolean(verifyToken('unsub-email', t));
  return (
    <main className="page space-y-4 pt-12 text-center">
      <h1 className="text-h2">광고성 메일 수신거부</h1>
      {!valid ? (
        <p className="text-body text-text-muted">
          링크가 올바르지 않거나 만료됐어요. 수신거부를 원하시면 {OPERATOR.email}으로 알려 주세요.
        </p>
      ) : done === '1' ? (
        <p role="status" className="rounded-card bg-accent-soft p-4 text-body">
          수신거부가 처리됐어요. 앞으로 머니ID의 광고성 메일을 보내지 않아요. 이미 신청하신 리포트 안내 같은 메일과는 별개예요.
        </p>
      ) : (
        <form action={unsubscribe} className="space-y-3">
          <input type="hidden" name="t" value={t} />
          <p className="text-body text-text-muted">강의·이벤트·새 콘텐츠 소식 메일(광고)을 더 이상 받지 않으시겠어요?</p>
          <button type="submit" className="btn-primary">
            수신거부하기
          </button>
        </form>
      )}
      <Link href="/" className="block text-body-sm text-accent-strong underline">
        머니ID 처음으로
      </Link>
    </main>
  );
}
