import type { Metadata } from 'next';
import { LegalPage, Section } from '@/components/LegalPage';
import { OPERATOR } from '@/lib/copy';

export const metadata: Metadata = { title: '개인정보처리방침' };

const ADDRESS = OPERATOR.address ?? '(출시 전 기재 예정)';

export default function PrivacyPage() {
  return (
    <LegalPage title="개인정보처리방침" updated="2026-11-29">
      <p>
        {OPERATOR.name}(이하 ‘운영자’)는 머니코드 서비스 이용자의 개인정보를 「개인정보 보호법」 등 관련 법령에 따라 안전하게
        처리합니다.
      </p>
      <Section title="1. 처리하는 개인정보와 목적">
        <ul className="list-disc space-y-1 pl-5">
          <li>진단만 이용하는 경우: 개인을 알아볼 수 있는 정보를 받지 않아요. 문항 응답과 결과만 익명으로 저장해 결과 주소를 제공하고 서비스 개선 통계에 씁니다.</li>
          <li>(필수) 리포트 이메일 신청 시: 이름, 이메일, 진단 결과, 만 14세 이상 확인 여부, 동의 일시 — 리포트 발송, 문의 응대, 중복·부정 이용 방지</li>
          <li>(선택) 이메일 마케팅 수신 동의 시: 이름, 이메일 — 새 콘텐츠·강의·이벤트 안내(광고성 정보) 발송</li>
          <li>(선택) 1:1 재무상담 연락 동의 시: 이름, 휴대폰 번호, 진단 결과 — 재무상담 안내 전화·문자 및 상담 과정에서의 보험 등 금융상품 안내·권유(광고성 연락은 밤 9시~아침 8시 제외)</li>
          <li>(선택) 서비스 알림 문자 동의 시: 휴대폰 번호 — 리포트 링크, 재검사 안내 등 서비스 알림(광고 아님)</li>
          <li>(선택) 문자 광고 수신 동의 시: 휴대폰 번호 — 강의·이벤트·새 콘텐츠 소식 문자(광고성 정보)</li>
          <li>자동 생성 정보: 접속 IP를 변환(해시)한 값 — 과도한 요청 방지. 원래 IP는 저장하지 않습니다.</li>
        </ul>
      </Section>
      <Section title="2. 보유 기간과 파기">
        <p>수집일로부터 2년 또는 동의 철회·수신 거부 시까지 보유하며, 기간이 지나면 지체 없이 복구할 수 없는 방법으로 삭제합니다. 휴대폰 번호는 사용 목적 동의가 모두 철회되면 즉시 삭제하고, 연락처가 하나도 남지 않으면 신청 정보 전체를 삭제합니다(진단 결과는 개인을 알아볼 수 없는 상태로 남음). 요청 제한용 기록은 7일 뒤 삭제합니다.</p>
      </Section>
      <Section title="3. 제3자 제공">
        <p>운영자는 이용자의 개인정보를 제3자에게 제공하지 않습니다. 법령에 따른 요청이 있는 경우는 예외로 합니다.</p>
      </Section>
      <Section title="4. 처리 위탁과 국외 이전">
        <p>서비스 운영을 위해 아래 업체에 처리를 위탁하며, 업체의 서버가 국외에 있어 개인정보가 국외로 이전될 수 있습니다. 이전은 서비스 이용 시 네트워크를 통해 이루어집니다.</p>
        <div className="overflow-x-auto">
          <table className="w-full text-body-sm">
            <thead>
              <tr className="text-left">
                <th scope="col" className="border-b border-border-strong py-2">수탁자</th>
                <th scope="col" className="border-b border-border-strong py-2">위탁 업무</th>
                <th scope="col" className="border-b border-border-strong py-2">이전 국가·항목</th>
              </tr>
            </thead>
            <tbody>
              {[
                ['Supabase Inc.', '데이터 저장', '미국 법인(서버: 대한민국 서울 리전) · 이름, 이메일, 휴대폰 번호, 진단 결과'],
                ['Resend, Inc.', '이메일 발송', '미국 · 이름, 이메일'],
                ['Vercel Inc.', '웹 서비스 호스팅', '미국 법인(서울 리전 처리) · 요청 정보'],
                ['Cloudflare, Inc.', '자동 입력 방지(Turnstile)', '미국 · 브라우저 정보'],
                ['Google LLC', '신청자 명단 관리(운영자 전용 스프레드시트)', '미국 등 · 이름, 이메일, 휴대폰 번호, 진단 유형, 동의 내역'],
              ].map(([who, what, where]) => (
                <tr key={who}>
                  <td className="border-b border-border py-2 font-bold">{who}</td>
                  <td className="border-b border-border py-2">{what}</td>
                  <td className="border-b border-border py-2">{where}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-body-sm text-text-muted">보유 기간은 위탁 계약 종료 또는 위 2항의 기간까지입니다. 국외 이전을 원하지 않으면 리포트 이메일 신청을 하지 않을 수 있으며, 이 경우에도 진단 결과는 화면에서 볼 수 있어요.</p>
      </Section>
      <Section title="5. 이용자의 권리">
        <p>언제든 개인정보 열람·정정·삭제·처리 정지와 동의 철회를 요청할 수 있습니다. 이메일 광고는 메일 하단 ‘수신거부’ 링크로, 문자 광고는 문자에 안내된 무료 수신거부 방법으로 바로 거부할 수 있고, 그 밖의 요청은 아래 연락처로 보내 주세요. 만 14세 미만은 신청할 수 없습니다.</p>
      </Section>
      <Section title="6. 안전성 확보 조치">
        <p>저장 데이터 접근은 서버로만 제한하고(행 수준 보안), 전송 구간을 암호화하며, 접근 권한을 최소화합니다.</p>
      </Section>
      <Section title="7. 쿠키 등 자동 수집 장치">
        <p>광고 추적 쿠키를 쓰지 않습니다. 화면 설정(라이트/다크)과 진단 진행 상태는 이용자 기기 안에만 저장됩니다.</p>
      </Section>
      <Section title="8. 개인정보 보호책임자">
        <ul className="list-disc space-y-1 pl-5">
          <li>운영자: {OPERATOR.name} · 책임자: {OPERATOR.representative}</li>
          <li>연락처: {OPERATOR.phone} · {OPERATOR.email}</li>
          <li>주소: {ADDRESS}</li>
        </ul>
      </Section>
      <Section title="9. 변경">
        <p>이 방침이 바뀌면 시행 7일 전부터 이 페이지로 알립니다.</p>
      </Section>
    </LegalPage>
  );
}
