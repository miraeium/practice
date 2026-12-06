import Link from 'next/link';
import { DISCLAIMER_SHORT } from '@/lib/copy';

export function SiteFooter() {
  return (
    <footer className="mt-10 space-y-2 text-center text-caption text-text-muted">
      <p>{DISCLAIMER_SHORT}</p>
      <nav aria-label="정책" className="flex justify-center gap-4">
        <Link href="/about" className="underline">머니ID란?</Link>
        <Link href="/privacy" className="underline">개인정보처리방침</Link>
        <Link href="/terms" className="underline">이용약관</Link>
      </nav>
      <p>© 미래이음랩</p>
    </footer>
  );
}
