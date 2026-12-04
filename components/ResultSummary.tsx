import Link from 'next/link';
import { Gauge } from './Gauge';
import { DisclaimerBox, DisclaimerLine } from './Disclaimer';
import { Markdown } from './Markdown';
import { ShareButtons } from './ShareButtons';
import { ReportRequest } from './ReportRequest';
import type { ResultView } from '@/lib/server/result-view';

/** 결과 요약 화면 (design-system.md §5.3) */
export function ResultSummary({ view, reveal, preview }: { view: ResultView; reveal: boolean; preview: boolean }) {
  const power = view.blocks[3]?.markdown.split('\n').find((l) => /^\d\. /.test(l)) ?? '';
  const action = view.blocks[6]?.markdown.split('\n').find((l) => l.startsWith('- [ ]')) ?? '';
  const [base, risk] = view.typeCode.split('-');

  return (
    <div className="space-y-3">
      <DisclaimerLine />
      <section className={`rounded-card bg-accent-soft p-5 ${reveal ? 'animate-reveal-pop' : ''}`} aria-labelledby="type-title">
        <p className="text-caption text-text-muted">나의 머니코드</p>
        <p className="text-display md:text-display-lg">
          {base}
          <span className="opacity-70">-{risk}</span>
        </p>
        <h1 id="type-title" className={`text-h1 ${reveal ? 'animate-fade-up [animation-delay:200ms]' : ''}`}>
          {view.nickname}
        </h1>
        <p className={`text-body-sm text-text-muted ${reveal ? 'animate-fade-up [animation-delay:280ms]' : ''}`}>
          {view.catchphrase}
        </p>
      </section>
      <p className="text-center text-caption text-text-muted">
        MBTI로는 {view.ref}와 닮은 결이에요 · 공식 검사와 무관 ·{' '}
        <Link href="/about" className="text-accent-strong underline">
          머니코드란?
        </Link>
      </p>

      <section className="card" aria-label="5축 성향">
        {view.axes.map((axis, i) => (
          <Gauge
            key={axis.id}
            index={i}
            animate={reveal}
            first={axis.poles.first}
            second={axis.poles.second}
            score={view.axisScores[axis.id]}
          />
        ))}
      </section>

      <section className="card space-y-3 text-body-sm">
        <div>
          <h2 className="text-h3">금융 초능력</h2>
          <Markdown source={power.replace(/^\d\. /, '')} />
        </div>
        <div>
          <h2 className="text-h3">이번 달 해볼 일</h2>
          <Markdown source={action.replace('- [ ]', '').trim()} />
        </div>
      </section>

      <ShareButtons typeCode={view.typeCode} nickname={view.nickname} />
      {preview ? (
        <section className="card space-y-2 text-center">
          <p className="text-body-sm text-text-muted">테스트 버전이에요. 이메일 리포트는 준비 중이라, 전체 리포트를 바로 보여드려요.</p>
          <Link href={`/result/${view.publicId}?report=full`} className="btn-primary">
            전체 리포트 보기
          </Link>
          <ReportRequest publicId={view.publicId} mode="contact" />
        </section>
      ) : (
        <ReportRequest publicId={view.publicId} />
      )}
      {!preview && view.reportUnlocked ? (
        <Link href={`/result/${view.publicId}?report=full`} className="block text-center text-body-sm text-accent-strong underline">
          전체 리포트 다시 보기
        </Link>
      ) : null}
      <DisclaimerBox />
    </div>
  );
}
