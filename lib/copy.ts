/** 고정 문구 — 바꾸면 화면·이메일 모두 반영된다 */

/** CLAUDE.md §3-2 고정 면책 (원문 그대로) */
export const DISCLAIMER_FULL =
  '본 진단과 리포트는 금융 교육·엔터테인먼트 목적이며, 투자 권유나 특정 금융상품 추천이 아닙니다. 투자 결정과 그 결과에 대한 책임은 본인에게 있습니다.';
export const DISCLAIMER_SHORT = '교육·엔터테인먼트 목적이며 투자 권유가 아닙니다';

/** research-mbti.md §4.2 B안 (D-07: 결과 화면 보조 문구 + /about 에서만) */
export const TRADEMARK_NOTE =
  '머니코드는 MBTI에서 영감을 받은 4축 구조를 금융 행동에 맞게 새로 설계한 자체 진단이며, 공식 MBTI® 검사 및 관련 기관과 무관합니다.';

/** 리포트 ⑥ 표 위·아래 고정 안내 (_spec.md §1) */
export const PORTFOLIO_TOP = '비상자금(생활비 3~6개월)을 먼저 채운 뒤, 매달 저축액을 나누는 예시예요.';
export const PORTFOLIO_BOTTOM = '비중은 나이·소득·목표에 따라 달라지는 예시일 뿐, 특정 상품 권유가 아니에요.';

/** 운영 주체 (decisions.md G절). 주소는 Q-11 미정 */
export const OPERATOR = {
  name: '미래이음랩',
  representative: '현승민 CFP',
  phone: '010-6411-1469',
  email: 'miraeium@gmail.com',
  address: null as string | null,
} as const;

export const CONSENT_VERSION = '2026-12-04b';

/** 동의 문구 (D-20). 화면·개인정보처리방침이 같은 문구를 쓴다 */
export const CONSENT_TEXT = {
  privacy:
    '수집 항목: 이름, 진단 결과, 이메일(리포트 신청 시) · 목적: 리포트 제공, 문의 응대, 중복·부정 이용 방지 · 보유 기간: 2년 또는 동의 철회 시까지. 동의를 거부할 수 있으나, 거부하면 신청할 수 없어요.',
  marketing:
    '새 콘텐츠·강의·이벤트 소식을 이메일로 보내드려요(광고). 동의하지 않아도 리포트를 받을 수 있고, 언제든 메일 하단에서 수신을 거부할 수 있어요.',
  consult:
    '수집 항목: 이름, 휴대폰 번호, 진단 결과 · 목적: 1:1 재무상담 안내 전화·문자, 상담 과정에서의 보험 등 금융상품 안내·권유 · 연락하는 사람: 운영자(현승민 CFP) · 보유 기간: 2년 또는 동의 철회 시까지. 밤 9시~아침 8시에는 연락하지 않으며, 동의하지 않아도 리포트를 그대로 볼 수 있고 언제든 철회할 수 있어요.',
  smsNotice:
    '수집 항목: 휴대폰 번호 · 목적: 리포트 링크, 90일 뒤 재검사 안내 같은 서비스 알림 문자(광고 아님) · 보유 기간: 2년 또는 동의 철회 시까지.',
  smsMarketing:
    '수집 항목: 휴대폰 번호 · 목적: 강의·이벤트·새 콘텐츠 소식 문자(광고). 문자 앞에 (광고)를 표기하고, 밤 9시~아침 8시에는 보내지 않으며, 언제든 수신을 거부할 수 있어요.',
} as const;

export const SERVICE_NAME = '머니코드';
