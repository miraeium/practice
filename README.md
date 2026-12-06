# 머니ID (moneyid)

15문항·약 100초로 금융 행동 성향 32유형을 알려 주는 진단 웹앱. 서비스: https://moneyid.miraeium.com (옛 주소 moneycode.miraeium.com은 리디렉션, D-29 전환 중이면 옛 주소로 접속)

- 처음 보는 분: **`docs/manual/머니ID_구축운영_매뉴얼.pdf`** (구축·운영 전 과정, 초보자용)
- 프로젝트 규칙: `CLAUDE.md` · 기획: `docs/PRD.md` · 결정 기록: `docs/decisions.md`
- 최근 보고: `docs/reports/phase-6-7.md`

## 개발

```bash
npm install
npm run dev          # http://localhost:3000 (환경변수 없으면 메모리 저장소·발송 생략)
npm test             # 단위 테스트
npx tsc --noEmit && npx eslint .
```

## 배포

GitHub `main`에 올리면 Vercel이 자동 배포합니다(리전 icn1). 환경변수 목록은 `.env.example`과 매뉴얼 제4장을 보세요.
비밀값은 Vercel 환경변수에만 넣고 코드·채팅에 적지 않습니다.
