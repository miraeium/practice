import Link from 'next/link';
import { SiteFooter } from '@/components/SiteFooter';

const SAMPLE_CODES = ['RDLB-W', 'CVHO-G', 'RVLB-G', 'CDHO-W', 'RDHO-G', 'CVLB-W', 'RVHB-G', 'CDLO-W'];

export default function Home() {
  return (
    <main className="page">
      <header className="flex items-center justify-between">
        <span className="text-h3">머니ID</span>
        <Link href="/about" className="text-body-sm text-accent-strong">
          머니ID란?
        </Link>
      </header>

      <section className="relative mt-5 overflow-hidden rounded-card bg-accent-soft px-5 py-7">
        <div className="absolute -right-12 -top-12 size-28 rounded-full bg-accent" aria-hidden />
        <h1 className="relative text-h1">
          나는 돈을 어떻게
          <br />
          관리하는 사람일까?
        </h1>
        <p className="relative mt-2 text-body text-text-muted">
          15문항, 약 100초.
          <br />
          나의 강점과 이번 달 해볼 일을 알려드려요.
        </p>
      </section>

      <Link href="/test" className="btn-primary mt-5">
        진단 시작하기
      </Link>
      <p className="mt-2 text-center text-caption text-text-muted">로그인 없이 바로 시작</p>

      <ul className="mt-6 grid grid-cols-3 gap-2 text-center" aria-label="머니ID로 얻는 것">
        {[
          ['32', '가지 머니ID'],
          ['30일', '액션 체크리스트'],
          ['2가지', '나와 맞는 유형 안내'],
        ].map(([big, small]) => (
          <li key={small} className="card px-2">
            <b className="block text-h2">{big}</b>
            <span className="text-caption text-text-muted">{small}</span>
          </li>
        ))}
      </ul>

      <div className="mt-6 overflow-hidden" aria-hidden>
        <div className="flex w-max gap-2 motion-safe:animate-[marquee_30s_linear_infinite]">
          {[...SAMPLE_CODES, ...SAMPLE_CODES].map((c, i) => (
            <span key={i} className="whitespace-nowrap rounded-full bg-surface-2 px-3 py-1.5 text-caption font-bold">
              {c}
            </span>
          ))}
        </div>
      </div>

      <section className="mt-8 space-y-3 text-body-sm text-text-muted">
        <h2 className="text-h3 text-text">이렇게 진행돼요</h2>
        <ol className="list-decimal space-y-1 pl-5">
          <li>돈과 관련된 15가지 상황에서 더 가까운 쪽을 골라요.</li>
          <li>이름과 이메일을 남기면 9가지 분석과 30일 액션이 담긴 리포트를 바로 열어 드리고 메일로도 보내 드려요.</li>
          <li>건너뛰어도 5가지 축으로 본 나의 머니ID 요약은 바로 확인할 수 있어요.</li>
        </ol>
      </section>

      <SiteFooter />
    </main>
  );
}
