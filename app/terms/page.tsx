import type { Metadata } from 'next';
import { LegalPage, Section } from '@/components/LegalPage';
import { DISCLAIMER_FULL, OPERATOR } from '@/lib/copy';

export const metadata: Metadata = { title: '이용약관' };

export default function TermsPage() {
  return (
    <LegalPage title="이용약관" updated="2026-11-29">
      <Section title="1. 서비스">
        <p>머니ID는 {OPERATOR.name}가 제공하는 무료 금융 성향 진단 서비스로, 15문항 응답을 바탕으로 금융 행동 경향과 교육용 리포트를 제공합니다.</p>
      </Section>
      <Section title="2. 서비스의 성격">
        <p>{DISCLAIMER_FULL}</p>
        <p>리포트의 상품 이야기는 예금·적금·연금계좌·인덱스 ETF 같은 상품 ‘종류’에 대한 일반적인 교육 내용이며, 특정 금융회사나 상품을 추천하지 않습니다. 성향 진단은 공식 심리검사가 아니며 결과는 응답에 따라 달라질 수 있습니다.</p>
      </Section>
      <Section title="3. 이용자의 의무">
        <p>타인의 이메일로 신청하거나, 자동화된 방법으로 반복 요청하는 등 서비스 운영을 방해하는 행위를 할 수 없습니다.</p>
      </Section>
      <Section title="4. 콘텐츠 권리">
        <p>문항·리포트·디자인의 권리는 운영자에게 있습니다. 개인적인 공유는 자유롭게 할 수 있지만, 상업적 재배포는 사전 동의가 필요합니다.</p>
      </Section>
      <Section title="5. 책임의 한계">
        <p>운영자는 리포트를 참고해 이용자가 내린 금융 결정의 결과에 책임지지 않습니다. 서비스는 사전 안내 후 변경·중단될 수 있습니다.</p>
      </Section>
      <Section title="6. 문의">
        <p>{OPERATOR.email}</p>
      </Section>
    </LegalPage>
  );
}
