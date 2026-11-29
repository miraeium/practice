import Link from 'next/link';

export default function ResultNotFound() {
  return (
    <main className="page space-y-4 pt-16 text-center">
      <h1 className="text-h2">이 결과를 찾을 수 없어요</h1>
      <p className="text-body text-text-muted">주소가 바뀌었거나 만료된 결과일 수 있어요.</p>
      <Link href="/test" className="btn-primary">새로 진단하기</Link>
    </main>
  );
}
