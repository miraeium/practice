import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ResultSummary } from '@/components/ResultSummary';
import { ReportFull } from '@/components/ReportFull';
import { ReportGate } from '@/components/ReportGate';
import { publicIdSchema } from '@/lib/schemas';
import { buildResultView } from '@/lib/server/result-view';
import { getStore } from '@/lib/server/store';
import { isPreviewMode } from '@/lib/server/env';

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export const dynamic = 'force-dynamic';

async function load(id: string) {
  if (!publicIdSchema.safeParse(id).success) return null;
  const stored = await getStore().getResult(id);
  return stored ? buildResultView(stored) : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const view = await load((await params).id);
  if (!view) return { title: '결과를 찾을 수 없어요', robots: { index: false } };
  return {
    title: `${view.typeCode} ${view.nickname}`,
    description: view.catchphrase,
    openGraph: { title: `${view.typeCode} ${view.nickname} · 머니ID`, description: `${view.catchphrase} — 15문항으로 나의 머니ID 찾기` },
    robots: { index: false, follow: false },
  };
}

export default async function ResultPage({ params, searchParams }: Props) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const view = await load(id);
  if (!view) notFound();
  const preview = isPreviewMode();
  const showFull = query.report === 'full' && (view.reportUnlocked || preview);
  // D-25: 15문항 직후(?new=1)에는 요약보다 리포트 신청 화면을 먼저 보여 준다. 건너뛰면 ?skip=1
  const showGate = !showFull && query.new === '1' && query.skip !== '1' && !view.reportUnlocked && !preview;
  return (
    <main className={showFull ? 'mx-auto w-full max-w-report px-5 pb-16' : 'page'}>
      {showFull ? (
        <ReportFull view={view} sent={query.sent === '1'} mailFailed={query.mail === 'failed'} />
      ) : showGate ? (
        <ReportGate publicId={view.publicId} />
      ) : (
        <ResultSummary view={view} reveal={query.new === '1'} preview={preview} />
      )}
    </main>
  );
}
