import type { ReactNode } from 'react';
import Link from 'next/link';
import { SiteFooter } from './SiteFooter';

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-report px-5 pb-16 pt-5">
      <Link href="/" className="text-body-sm text-accent-strong">← 머니코드</Link>
      <h1 className="mt-4 text-h1">{title}</h1>
      <p className="mt-1 text-caption text-text-muted">시행일 {updated}</p>
      <div className="legal mt-6 space-y-6 text-body">{children}</div>
      <SiteFooter />
    </main>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-h3">{title}</h2>
      {children}
    </section>
  );
}
