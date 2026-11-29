import type { Metadata } from 'next';
import { QuizClient } from '@/components/QuizClient';
import { questionSet } from '@/lib/content';

export const metadata: Metadata = { title: '진단하기', robots: { index: false } };

export default function TestPage() {
  return (
    <main className="page">
      <QuizClient set={questionSet} />
    </main>
  );
}
