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

export const CONSENT_VERSION = '2026-11-29';

export const SERVICE_NAME = '머니코드';
