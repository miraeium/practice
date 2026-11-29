# Phase 6 구현 계획 (승인 대기)

| 항목 | 내용 |
|---|---|
| 작성 역할 | 풀스택 엔지니어 |
| 상태 | **승인 전 — 이 문서가 승인되기 전에는 앱 코드를 작성하지 않는다** |
| 근거 | `CLAUDE.md`, `docs/PRD.md`, `docs/decisions.md`(D-01~D-16), `content/*`, `docs/design/design-system.md` |
| 버전 조사 | 2026-11-29 npm 레지스트리 기준 |

---

## 1. 기술 스택과 버전

| 영역 | 선택 | 버전 | 메모 |
|---|---|---|---|
| 프레임워크 | Next.js App Router | 16.x | React 19 |
| 언어 | TypeScript strict | Next가 공식 지원하는 최신 5.x 계열 | `noUncheckedIndexedAccess`, `any` 금지(ESLint `no-explicit-any: error`) |
| 스타일 | Tailwind CSS | **3.4.19 고정** (D-17) | Phase 5 `tailwind.config.ts` 그대로 사용, 컴파일 검증 완료 |
| 검증 | zod | 4.x | 모든 API 입력·환경변수 |
| DB | Supabase(Postgres) + `@supabase/supabase-js` | 2.x | 서버에서만 service_role 사용 |
| 이메일 | Resend + `@react-email/components` | 6.x / 1.x | table 레이아웃 |
| 봇 방지 | Cloudflare Turnstile | — | 서버에서 토큰 검증 |
| ID | nanoid | 6.x | 결과 공개 ID 21자 |
| 테스트 | Vitest(단위) + Playwright(E2E) | 5.x / 1.65 | 로컬 Postgres 16으로 SQL 통합 테스트 |
| 배포 | Vercel(서울 icn1) | — | Phase 7 |

## 2. 파일 구조

```
practice/
├─ app/
│  ├─ layout.tsx                 # lang="ko", Pretendard(next/font/local), 메타 기본값
│  ├─ globals.css                # Phase 5 토큰 (이미 있음)
│  ├─ page.tsx                   # / 랜딩
│  ├─ about/page.tsx             # /about '머니코드란?' (D-07 대응표, 측정 한계 고지) ※추가 라우트
│  ├─ test/page.tsx              # /test 문항 (클라이언트 컴포넌트)
│  ├─ result/[id]/
│  │  ├─ page.tsx                # 결과 요약 + 리포트 전문(?report=full)
│  │  ├─ loading.tsx / not-found.tsx / error.tsx
│  │  └─ opengraph-image.tsx     # 유형별 OG 이미지 (Phase 7에서 완성)
│  ├─ unsubscribe/page.tsx       # /unsubscribe 확인 화면 + 처리(서버 액션)
│  ├─ privacy/page.tsx           # 개인정보처리방침
│  ├─ terms/page.tsx             # 이용약관
│  └─ api/
│     ├─ submit/route.ts         # POST 답안 → 서버 채점 → responses 저장 → public_id 반환
│     ├─ send-report/route.ts    # POST 이름·이메일·동의·Turnstile → leads upsert → 메일 발송
│     └─ unsubscribe/route.ts    # POST 원클릭 수신거부(RFC 8058, 메일 헤더용) ※추가 라우트
├─ components/                   # Button, OptionCard, Gauge, ProgressBar, ReportBlock, ConsentForm, BottomSheet, ThemeToggle, Disclaimer …
├─ emails/
│  └─ ReportEmail.tsx            # React Email 템플릿 (table 레이아웃, 다크모드 대응)
├─ lib/
│  ├─ content/                   # 문항·리포트 로더(빌드 타임), 근거 문장 선택
│  ├─ scoring.ts                 # 채점 (content/scoring.md 의사코드 그대로) — 서버·테스트 공용 순수 함수
│  ├─ schemas.ts                 # zod 스키마 (요청 본문)
│  └─ server/                    # 전부 `import 'server-only'`
│     ├─ env.ts                  # 환경변수 zod 검증 (비밀키는 여기서만 읽음)
│     ├─ supabase.ts             # service_role 클라이언트
│     ├─ rate-limit.ts           # DB 함수 호출
│     ├─ turnstile.ts            # siteverify
│     ├─ mailer.ts               # Resend 발송 + 3회 지수 백오프 + email_logs
│     ├─ tokens.ts               # 수신거부 HMAC 토큰, IP 해시
│     └─ marketing.ts            # (광고) 제목, 야간 발송 차단
├─ supabase/migrations/0001_init.sql
├─ scripts/
│  ├─ build-content.ts           # content/reports/*.md → 타입 있는 JSON (빌드 시 검증)
│  └─ check_reports.py           # (이미 있음)
├─ tests/
│  ├─ unit/                      # 채점·근거 선택·스키마·광고 표기·야간 차단·토큰
│  ├─ db/                        # 로컬 Postgres로 마이그레이션·RLS·rate limit 테스트
│  └─ e2e/                       # Playwright: 진단 → 결과 → 이메일 폼(발송은 모의)
├─ content/ docs/                # (이미 있음)
├─ .env.example                  # 키 이름만, 값 없음
├─ middleware.ts                 # 보안 헤더(CSP 등)
└─ tailwind.config.ts / postcss.config.mjs / next.config.ts / tsconfig.json / eslint.config.mjs
```

## 3. 사용자 흐름과 API

```
/test (답안 15개, 브라우저 sessionStorage에 진행 저장)
  └─ POST /api/submit { answers, questionVersion, utm }
        zod 검증(15개 전부, A/B) → 서버 채점(scoring.ts) → responses INSERT(public_id) → { publicId }
  └─ /result/{publicId}  ← 이메일 없이 요약 열람 (핵심 UX 규칙)
        └─ 바텀시트 → POST /api/send-report { publicId, name, email, ageConfirmed, consentPrivacy, consentMarketing, turnstileToken }
              ① zod 검증 ② Turnstile 검증 ③ rate limit(IP 시간당 5, 이메일 하루 3)
              ④ leads UPSERT(email 기준, 동의 시각 저장) ⑤ responses.lead_id 연결
              ⑥ 리포트 메일 발송(재시도 3회, 시도마다 email_logs) ⑦ { ok } → 화면에 리포트 전문
```

| 라우트 | 메서드 | 응답 | 오류 |
|---|---|---|---|
| `/api/submit` | POST | 201 `{ publicId }` | 400 검증 실패, 429 과다 요청(IP 시간당 30), 500 |
| `/api/send-report` | POST | 200 `{ ok: true }` | 400, 403 Turnstile 실패, 404 결과 없음, 429 rate limit, 502 메일 최종 실패(입력 보존, 재시도 안내) |
| `/api/unsubscribe` | POST | 200 | 400 토큰 오류 |

- **채점은 서버에서만 확정**(PRD F-04). 클라이언트가 보낸 결과 값은 받지 않는다.
- 결과 페이지는 `public_id`로 조회하며 **이름·이메일을 절대 표시하지 않는다.**
- 같은 이메일 재제출: `leads`는 최신 유형으로 갱신, `responses`는 누적(D-06).

## 4. DB 스키마 (`supabase/migrations/0001_init.sql`)

요청 스키마에 D-04 조정안을 반영한 최종안.

```sql
create extension if not exists citext;

create table public.leads (
  id                   uuid primary key default gen_random_uuid(),
  name                 text not null check (char_length(name) between 1 and 20),
  email                citext not null,
  type_code            text not null check (type_code ~ '^[CR][DV][LH][BO]-[GW]$'),
  axis_scores          jsonb not null,
  age_confirmed        boolean not null check (age_confirmed),           -- 만 14세 이상
  consent_privacy      boolean not null check (consent_privacy),         -- 필수 동의
  consent_marketing    boolean not null default false,                   -- 선택 동의
  consent_at           timestamptz not null,                             -- 필수 동의 시각
  consent_marketing_at timestamptz,                                      -- 선택 동의 시각(2년 주기 안내 기준)
  consent_version      text not null,                                    -- 동의문 버전
  unsubscribed_at      timestamptz,
  utm_source           text,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);
create unique index leads_email_key on public.leads (email);

create table public.responses (
  id               uuid primary key default gen_random_uuid(),
  public_id        text not null unique,                                 -- URL용 21자
  lead_id          uuid references public.leads(id) on delete set null,  -- 이메일 전에는 NULL
  answers          jsonb not null,
  type_code        text not null,
  axis_scores      jsonb not null,
  question_version text not null,
  utm_source       text,
  created_at       timestamptz not null default now()
);
create index responses_lead_id_idx on public.responses (lead_id);

create table public.email_logs (
  id                  uuid primary key default gen_random_uuid(),
  lead_id             uuid references public.leads(id) on delete set null,
  response_id         uuid references public.responses(id) on delete set null,
  kind                text not null check (kind in ('report','marketing')),
  attempt             smallint not null,
  status              text not null check (status in ('sent','failed','skipped')),
  provider_message_id text,
  error               text,
  created_at          timestamptz not null default now()
);

create table public.rate_limit_events (
  id         bigint generated always as identity primary key,
  bucket     text not null,          -- 'submit_ip' | 'report_ip' | 'report_email'
  key_hash   text not null,          -- IP·이메일은 HMAC 해시로만 저장(원문 저장 안 함)
  created_at timestamptz not null default now()
);
create index rate_limit_lookup_idx on public.rate_limit_events (bucket, key_hash, created_at desc);

-- 원자적 확인+기록: 한도 안이면 기록하고 true, 넘으면 false
create function public.hit_rate_limit(p_bucket text, p_key text, p_limit int, p_window interval)
returns boolean language plpgsql security definer set search_path = public as $$ … $$;

-- RLS: 전 테이블 활성, 정책 없음 → anon·authenticated는 읽기/쓰기 불가, 서버(service_role)만 접근
alter table public.leads enable row level security;   -- (나머지 3개 테이블 동일)
revoke all on function public.hit_rate_limit from public, anon, authenticated;
```

- 오래된 `rate_limit_events`는 7일 뒤 삭제(Phase 7에서 예약 작업).
- 개인정보 파기: 보유기간(2년) 경과 리드 삭제 쿼리는 Phase 7 운영 문서에.

## 5. 이메일 발송

| 항목 | 구현 |
|---|---|
| 템플릿 | `emails/ReportEmail.tsx`: 600px table, 인라인 스타일, flex/grid 금지, 9블록 전문 + 면책 + 발신자 정보 + 수신거부 링크 |
| 호환 | Gmail·Outlook·네이버메일·애플메일: 시스템 서체, 배경 흰색/연회색, 글자 #0B132B(자동 반전에도 읽힘), Apple Mail용 다크 스타일, Outlook용 `mso` 조건부 주석 |
| 재시도 | 실패 시 0.5초 → 2초 → 8초 지수 백오프(총 3회 재시도). 같은 요청 중복 방지용 Resend idempotency key |
| 로그 | **모든 시도**를 `email_logs`에 기록(성공·실패·오류 메시지) |
| 광고 표기 | `kind='marketing'`이면 제목 앞 `(광고)` 자동, 21:00~08:00(KST) 발송 차단(`skipped` 기록) |
| 수신거부 | 모든 메일에 `List-Unsubscribe`(링크 + mailto 없음) + `List-Unsubscribe-Post: List-Unsubscribe=One-Click` 헤더, 본문 하단 링크. 토큰은 lead_id의 HMAC 서명(이메일 평문 노출 없음) |
| 리포트 메일 | 거래성 메일(사용자 요청). 광고 문구 없음 |
| 마케팅 발송 | v1은 **발송 함수와 표기·차단 로직까지** 구현. 실제 캠페인 발송 화면·배치는 Q-12 결정 뒤(운영자 대시보드는 v1.1) |

## 6. 보안·개인정보

- 비밀키(`SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `TURNSTILE_SECRET_KEY`, `APP_HMAC_SECRET`)는 `lib/server/env.ts`에서만 읽고, 해당 모듈은 `import 'server-only'`. 브라우저용 공개값은 `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `NEXT_PUBLIC_SITE_URL` 2개뿐.
- **Supabase anon 키를 쓰지 않는다**: 브라우저가 DB에 직접 접근하는 기능이 없으므로 공개 키 자체가 불필요.
- IP는 저장하지 않고 HMAC 해시만 rate limit에 사용.
- 보안 헤더: CSP(Turnstile·자체 도메인만), `X-Content-Type-Options`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`.
- 결과 공개 ID 21자(추측 불가), 결과 페이지에 PII 없음, `robots`에서 `/result/*` 색인 제외.
- 매 단계 종료 시 CLAUDE.md §7 자가 점검 4항목(빌드 산출물 검사 포함) 실행.

## 7. 콘텐츠 파이프라인

- `scripts/build-content.ts`가 빌드 전에 `content/questions.json`, `content/reports/*.md`, `_evidence.json`을 읽어 9블록·G/W 변형·근거 토큰을 파싱하고 **형식이 어긋나면 빌드 실패**.
- 근거 문장 선택 규칙(`_evidence.json` `_rule`): 판정된 극을 고른 문항 중 역채점 문항 우선, 없으면 번호가 빠른 문항.
- ⑥ 표 위·아래 안내문, 면책 문구는 앱 컴포넌트가 고정 삽입(`_spec.md` §1).
- 리포트 전문 화면과 이메일은 같은 파싱 결과를 쓴다(내용 불일치 방지).

## 8. 품질 기준과 검증

| 기준 | 검증 방법 |
|---|---|
| `any` 금지, 타입 오류 0 | `tsc --noEmit`, ESLint |
| 채점 정확성 | 단위 테스트: 32,768개 응답 조합 전수 채점 → Phase 3 파이썬 결과와 일치 |
| 서버 검증 | zod 스키마 테스트(부분 응답·잘못된 값 거부) |
| DB | 로컬 Postgres 16에 마이그레이션 적용 → RLS로 anon 접근 거부, rate limit 함수 한도·창 동작 테스트 |
| 이메일 | React Email 렌더 → HTML에 flex/grid 없음·면책·수신거부 포함 자동 확인. 실제 4개 메일함 확인은 Resend 연결 후 |
| 로딩·에러·빈 상태 | 화면마다 구현, Playwright로 확인 |
| 모바일·접근성 | Playwright(휴대폰 화면) 스크린샷을 Phase 5 미리보기와 비교, 키보드만으로 진단 완료 테스트 |
| 성능 90+ | 로컬 프로덕션 빌드 Lighthouse 모바일 측정(Chromium 내장) |
| 비밀키 | §7 자가 점검 4항목 |

## 9. 구현 순서 (단계마다 커밋·보고)

| 단계 | 내용 | 외부 계정 필요 |
|---|---|---|
| 6-1 | 프로젝트 골격, 콘텐츠 파이프라인, 채점, 단위 테스트 | 없음 |
| 6-2 | 화면 5종 + /about·/privacy·/terms, 로딩·에러·빈 상태, 모션·접근성 | 없음 |
| 6-3 | DB 마이그레이션(로컬 Postgres 검증), API 2종, rate limit, Turnstile(테스트 키) | 없음(테스트 키) |
| 6-4 | 이메일 템플릿·발송·재시도·로그, 수신거부, 광고 표기 | 없음(모의 발송) |
| 6-5 | 외부 서비스 연결 + 실제 발송 테스트 + 테스트 링크 준비 | **Supabase, Resend, Turnstile** |

- Cloudflare Turnstile은 공식 **테스트용 키**가 있어 계정 없이 6-3까지 진행 가능.
- 6-5에서 계정을 하나씩 함께 연결(Q-04). 키는 채팅에 붙여넣지 않고 보안 입력 카드로 받는다.
- 이 작업 환경에서 Supabase·Resend·Cloudflare 접속이 막혀 있으면 6-5 시점에 'practice' 환경 허용 목록에 해당 주소를 추가 요청한다.

## 10. 결정해 주실 것

| ID | 결정 | 추천 |
|---|---|---|
| D-17 | Tailwind 버전 | **① v3.4 고정**(Phase 5 설정 검증 완료, 안정). v4 이전은 v1.1 |
| D-18 | 요청서에 없는 라우트 2개 추가: `/about`(D-07 대응표·측정 한계 고지), `/api/unsubscribe`(Gmail 원클릭 수신거부 필수 요건) | **추가** |
| D-19 | 결과 화면 "결과 카드 저장" 버튼 | **① v1은 '링크 복사 + 휴대폰 공유하기'만, 이미지 저장은 v1.1**(요청서 백로그와 일치) / ② v1에 포함(공수 +1단계) |

## 11. OPEN QUESTIONS

| ID | 질문 | 필요 시점 |
|---|---|---|
| Q-11 | 사업장 주소(개인정보처리방침·광고 메일 발신자 표기) | 6-2(정책 페이지) — 없으면 빈칸 표시 후 출시 전 필수 |
| Q-12 | 마케팅 메일 첫 활용 계획·빈도 | 6-4 이후 |
