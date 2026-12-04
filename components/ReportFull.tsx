import Link from 'next/link';
import { DisclaimerBox, DisclaimerLine } from './Disclaimer';
import { Markdown } from './Markdown';
import { ActionChecklist } from './ActionChecklist';
import { ThemeToggle } from './ThemeToggle';
import { PORTFOLIO_BOTTOM, PORTFOLIO_TOP } from '@/lib/copy';
import type { ResultView } from '@/lib/server/result-view';

const OPEN_BLOCKS = new Set([1, 2, 3, 4]); // D-15: ①~④ 펼침, ⑤~⑨ 접힘

/** 리포트 전문 (design-system.md §5.5) */
export function ReportFull({ view, sent, mailFailed }: { view: ResultView; sent: boolean; mailFailed: boolean }) {
  return (
    <div className="space-y-3">
      <div className="sticky top-0 z-10 -mx-5 flex items-center justify-between bg-surface/95 px-5 py-3 backdrop-blur">
        <p className="text-body-sm">
          <b className="text-accent-strong">{view.typeCode}</b> {view.nickname}
        </p>
        <ThemeToggle />
      </div>
      {sent ? (
        <p role="status" className="rounded-card bg-accent-soft p-3 text-center text-body-sm">
          메일을 보냈어요. 받은편지함(또는 프로모션함)을 확인해 주세요.
        </p>
      ) : null}
      {mailFailed ? (
        <p role="alert" className="rounded-card bg-notice-bg p-3 text-center text-body-sm text-notice-text">
          메일 발송이 지연되고 있어요. 리포트는 이 화면에서 바로 볼 수 있어요.
        </p>
      ) : null}
      <DisclaimerLine />
      {view.blocks.map((block) => {
        const title = (
          <h2 className="text-h3">
            {'①②③④⑤⑥⑦⑧⑨'.charAt(block.no - 1)} {block.title}
          </h2>
        );
        const body =
          block.no === 7 ? (
            <ActionChecklist storageKey={`moneycode:actions:${view.publicId}`} markdown={block.markdown} />
          ) : block.no === 6 ? (
            <>
              <p className="text-body-sm text-text-muted">{PORTFOLIO_TOP}</p>
              <Markdown source={block.markdown} />
              <p className="text-caption text-text-muted">{PORTFOLIO_BOTTOM}</p>
            </>
          ) : (
            <Markdown source={block.markdown} />
          );
        if (OPEN_BLOCKS.has(block.no)) {
          return (
            <section key={block.no} className="card space-y-3">
              {title}
              {body}
            </section>
          );
        }
        const firstLine = block.markdown.split('\n').find((l) => l.trim() && !l.startsWith('|')) ?? '';
        return (
          <details key={block.no} className="card group">
            <summary className="cursor-pointer list-none space-y-1">
              {title}
              <span className="line-clamp-1 block text-body-sm text-text-muted group-open:hidden">
                {firstLine.replace(/[*⟪⟫]|^\d\. |^- (\[ \] )?/g, '')}
              </span>
              <span className="block text-caption text-accent-strong group-open:hidden">펼치기 ▾</span>
            </summary>
            <div className="mt-3 space-y-3">{body}</div>
          </details>
        );
      })}
      <DisclaimerBox />
      <div className="grid grid-cols-2 gap-2">
        <Link href={`/result/${view.publicId}`} className="btn-secondary">
          요약으로
        </Link>
        <Link href="/test" className="btn-secondary">
          다시 진단하기
        </Link>
      </div>
    </div>
  );
}
