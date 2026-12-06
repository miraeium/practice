'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Choice, QuestionSet } from '@/lib/content/types';

type Answers = Record<string, Choice>;
type Phase = 'question' | 'cheer' | 'submitting' | 'error';

const ADVANCE_MS = 180;
const CHEER_MS = 1200;

function restore(storageKey: string, set: QuestionSet): { answers: Answers; index: number } {
  try {
    const utm = new URLSearchParams(window.location.search).get('utm_source');
    if (utm) sessionStorage.setItem('moneycode:utm', utm.slice(0, 64));
    const saved = JSON.parse(sessionStorage.getItem(storageKey) ?? '{}') as Answers;
    const firstOpen = set.questions.findIndex((q) => !saved[q.id]);
    return { answers: saved, index: firstOpen === -1 ? set.questions.length - 1 : firstOpen };
  } catch {
    return { answers: {}, index: 0 };
  }
}

export default function Quiz({ set }: { set: QuestionSet }) {
  const router = useRouter();
  const storageKey = `moneycode:answers:${set.version}`;
  const total = set.questions.length;

  // 새로고침해도 진행 상태 유지(F-03). 이 컴포넌트는 브라우저에서만 그려진다(QuizClient).
  const [initial] = useState(() => restore(storageKey, set));
  const [answers, setAnswers] = useState<Answers>(initial.answers);
  const [index, setIndex] = useState(initial.index);
  const [direction, setDirection] = useState<'next' | 'prev'>('next');
  const [phase, setPhase] = useState<Phase>('question');
  const [cheer, setCheer] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  useEffect(() => {
    document.getElementById('quiz-focus')?.focus({ preventScroll: true });
  }, [index, phase]);

  const submit = useCallback(
    async (final: Answers) => {
      setPhase('submitting');
      setError(null);
      try {
        const utmSource = sessionStorage.getItem('moneycode:utm') ?? undefined;
        const res = await fetch('/api/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ answers: final, questionVersion: set.version, utmSource }),
        });
        const data = (await res.json()) as { publicId?: string; error?: string };
        if (!res.ok || !data.publicId) throw new Error(data.error ?? '잠시 후 다시 시도해 주세요');
        sessionStorage.removeItem(storageKey);
        router.push(`/result/${data.publicId}?new=1`);
      } catch (e) {
        setError(e instanceof Error ? e.message : '잠시 후 다시 시도해 주세요');
        setPhase('error');
      }
    },
    [router, set.version, storageKey],
  );

  const goNext = useCallback(
    (next: Answers) => {
      const done = index + 1;
      if (done >= total) {
        void submit(next);
        return;
      }
      const cheerItem = set.interstitials.find((c) => c.afterQuestion === done);
      setDirection('next');
      if (cheerItem) {
        setCheer(cheerItem.text);
        setPhase('cheer');
        timer.current = setTimeout(() => {
          setPhase('question');
          setIndex(done);
        }, CHEER_MS);
      } else {
        setIndex(done);
      }
    },
    [index, set.interstitials, submit, total],
  );

  const choose = useCallback(
    (choice: Choice) => {
      if (phase !== 'question') return;
      const q = set.questions[index];
      if (!q) return;
      const next = { ...answers, [q.id]: choice };
      setAnswers(next);
      try {
        sessionStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        /* 무시 */
      }
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => goNext(next), ADVANCE_MS);
    },
    [answers, goNext, index, phase, set.questions, storageKey],
  );

  const back = useCallback(() => {
    if (phase !== 'question' || index === 0) return;
    if (timer.current) clearTimeout(timer.current);
    setDirection('prev');
    setIndex(index - 1);
  }, [index, phase]);

  const skipCheer = () => {
    if (phase !== 'cheer') return;
    if (timer.current) clearTimeout(timer.current);
    setPhase('question');
    setIndex(index + 1);
  };

  // 키보드: 1/← = A, 2/→ = B, Backspace = 이전
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey) return;
      if (e.key === '1' || e.key === 'ArrowLeft') choose('A');
      else if (e.key === '2' || e.key === 'ArrowRight') choose('B');
      else if (e.key === 'Backspace') back();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [back, choose]);

  const q = set.questions[index];
  const progress = Math.round(((index + (phase === 'submitting' ? 1 : 0)) / total) * 100);

  if (phase === 'submitting') return <Analyzing />;

  if (phase === 'error') {
    return (
      <section className="space-y-4 pt-10 text-center" role="alert">
        <h1 id="quiz-focus" tabIndex={-1} className="text-h2">
          결과를 만들지 못했어요
        </h1>
        <p className="text-body text-text-muted">{error}</p>
        <button type="button" className="btn-primary" onClick={() => void submit(answers)}>
          다시 시도하기
        </button>
      </section>
    );
  }

  return (
    <section>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={back}
          disabled={index === 0 || phase !== 'question'}
          className="flex size-tap items-center justify-center rounded-control text-h3 disabled:opacity-30"
          aria-label="이전 문항"
        >
          ←
        </button>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-gauge-track" aria-hidden>
          <div className="h-full rounded-full bg-primary transition-[width] duration-base ease-out" style={{ width: `${progress}%` }} />
        </div>
        <span className="tabular text-caption text-text-muted" aria-live="polite">
          {Math.min(index + 1, total)} / {total}
        </span>
      </div>

      {phase === 'cheer' && cheer ? (
        <button
          type="button"
          onClick={skipCheer}
          className="mt-16 w-full animate-fade-up rounded-card bg-accent-soft p-6 text-center text-body"
        >
          <span id="quiz-focus" tabIndex={-1} className="block whitespace-pre-line font-bold" aria-live="polite">
            {cheer}
          </span>
          <span className="mt-2 block text-caption text-text-muted">탭하면 바로 넘어가요</span>
        </button>
      ) : q ? (
        <div key={q.id} className={direction === 'next' ? 'animate-slide-in-next' : 'animate-slide-in-prev'}>
          <h1 id="quiz-focus" tabIndex={-1} className="mb-6 mt-8 text-h2 outline-none">
            {q.text}
          </h1>
          <div role="radiogroup" aria-labelledby="quiz-focus" className="space-y-3">
            {(['A', 'B'] as const).map((key) => {
              const selected = answers[q.id] === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => choose(key)}
                  className={`flex min-h-[72px] w-full items-center gap-3 rounded-card border-2 px-4 py-3 text-left text-h3 transition-colors duration-fast active:animate-press ${
                    selected ? 'border-primary bg-surface-2' : 'border-transparent bg-surface'
                  }`}
                >
                  <span className="flex size-8 flex-none items-center justify-center rounded-full border border-border-strong bg-bg text-caption">
                    {key}
                  </span>
                  {q.options[key].label}
                </button>
              );
            })}
          </div>
          <p className="mt-4 hidden text-center text-caption text-text-muted md:block">키보드 1 / 2 로 선택 · Backspace 이전</p>
        </div>
      ) : null}
    </section>
  );
}

function Analyzing() {
  return (
    <section className="pt-24 text-center" role="status" aria-live="polite">
      <div className="flex justify-center gap-2 text-display" aria-hidden style={{ perspective: 400 }}>
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} className="inline-block animate-letter-flip text-accent-strong" style={{ animationDelay: `${i * 120}ms` }}>
            ?
          </span>
        ))}
      </div>
      <p className="mt-6 text-h3">머니ID를 분석하고 있어요</p>
    </section>
  );
}
