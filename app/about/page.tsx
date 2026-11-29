import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPage, Section } from '@/components/LegalPage';
import { content, questionSet } from '@/lib/content';
import { TRADEMARK_NOTE } from '@/lib/copy';

export const metadata: Metadata = { title: '머니코드란?' };

export default function AboutPage() {
  const reports = Object.values(content.reports).sort((a, b) => a.code.localeCompare(b.code));
  const axes = [...questionSet.axes].sort((a, b) => a.order - b.order);
  return (
    <LegalPage title="머니코드란?" updated="2026-11-29">
      <Section title="돈 습관을 5가지 축으로 봐요">
        <p>
          머니코드는 15가지 돈 상황에서 고른 답을 바탕으로, 돈 정보를 어디서 얻는지부터 손실 앞에서 어떻게 느끼는지까지 5가지
          축의 경향을 보여드려요. 결과는 기본 16유형에 위험반응(단단한 G / 섬세한 W)을 더한 32가지 코드 중 하나예요.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-body-sm">
            <thead>
              <tr className="text-left">
                <th scope="col" className="border-b border-border-strong py-2">축</th>
                <th scope="col" className="border-b border-border-strong py-2">두 가지 경향</th>
              </tr>
            </thead>
            <tbody>
              {axes.map((a) => (
                <tr key={a.id}>
                  <td className="border-b border-border py-2 font-bold">{a.name}</td>
                  <td className="border-b border-border py-2">
                    {a.poles.first.code} {a.poles.first.label} · {a.poles.second.code} {a.poles.second.label}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
      <Section title="결과는 정답이 아니라 거울이에요">
        <p>
          성격 유형 진단은 사람을 16칸에 딱 나누는 도구가 아니라, 지금 나의 경향을 돌아보는 거울에 가깝습니다. 연구에 따르면 유형
          검사는 다시 하면 결과가 달라지는 경우가 적지 않고, 대부분의 사람은 양 끝이 아닌 중간 어딘가에 있습니다. 그래서
          머니코드는 유형과 함께 축별 ‘성향 강도’를 보여드리고, 15문항의 짧은 진단인 만큼 결과를 정답이 아닌 출발점으로
          활용하시길 권합니다.
        </p>
      </Section>
      <Section title="MBTI와의 관계">
        <p>{TRADEMARK_NOTE}</p>
        <p className="text-body-sm text-text-muted">
          위험반응 축(G/W)의 대응은 공식 MBTI가 아닌 일부 온라인 성격 검사의 A/T 지표를 참고했어요.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-body-sm">
            <thead>
              <tr className="text-left">
                <th scope="col" className="border-b border-border-strong py-2">머니코드</th>
                <th scope="col" className="border-b border-border-strong py-2">닉네임</th>
                <th scope="col" className="border-b border-border-strong py-2">닮은 결</th>
              </tr>
            </thead>
            <tbody>
              {reports.map((r) => (
                <tr key={r.code}>
                  <td className="border-b border-border py-2 font-bold">{r.code}-G / -W</td>
                  <td className="border-b border-border py-2">{r.nickname}</td>
                  <td className="border-b border-border py-2">{r.ref}-A / -T</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
      <Link href="/test" className="btn-primary">진단 시작하기</Link>
    </LegalPage>
  );
}
