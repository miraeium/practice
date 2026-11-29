'use client';

import dynamic from 'next/dynamic';
import type { QuestionSet } from '@/lib/content/types';

/** 문항 화면은 브라우저 저장소(진행 상태)를 쓰므로 브라우저에서만 그린다 */
const Quiz = dynamic(() => import('./Quiz'), {
  ssr: false,
  loading: () => (
    <div className="space-y-4 pt-2" aria-busy="true" aria-label="문항을 불러오는 중">
      <div className="h-2 animate-pulse rounded-full bg-surface-2" />
      <div className="mt-8 h-20 animate-pulse rounded-card bg-surface-2" />
      <div className="h-[72px] animate-pulse rounded-card bg-surface-2" />
      <div className="h-[72px] animate-pulse rounded-card bg-surface-2" />
    </div>
  ),
});

export function QuizClient({ set }: { set: QuestionSet }) {
  return <Quiz set={set} />;
}
