import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="page space-y-4 pt-16 text-center">
      <h1 className="text-h2">페이지를 찾을 수 없어요</h1>
      <Link href="/" className="btn-primary">처음으로</Link>
    </main>
  );
}
