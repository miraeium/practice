'use client';

export default function ResultError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="page space-y-4 pt-16 text-center" role="alert">
      <h1 className="text-h2">결과를 불러오지 못했어요</h1>
      <p className="text-body text-text-muted">잠시 후 다시 시도해 주세요. 문제가 계속되면 miraeium@gmail.com 으로 알려 주세요.</p>
      <button type="button" className="btn-primary" onClick={reset}>다시 시도하기</button>
    </main>
  );
}
