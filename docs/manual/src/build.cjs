const fs = require('fs');
const path = require('path');
const D = require('docx');
const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, BorderStyle, ShadingType, AlignmentType,
  HeadingLevel, ImageRun, LineRuleType, PageBreak, Footer, PageNumber, TableOfContents, LevelFormat, VerticalAlign } = D;

const IMG = path.resolve(__dirname, '../img');
const FONT = '맑은 고딕';
const NAVY = '1B2A4E', BLUE = '2563EB', GRAY = '5B6475', LINE = 'C9D2E3';
const W = 9026; // A4 본문 폭(DXA)

const r = (text, o = {}) => new TextRun({ text, font: FONT, size: o.size ?? 21, bold: o.bold, color: o.color, italics: false });
// **굵게** 지원
const runs = (s, o = {}) => s.split(/(\*\*[^*]+\*\*)/).filter(Boolean).map((t) => (t.startsWith('**') ? r(t.slice(2, -2), { ...o, bold: true }) : r(t, o)));
const P = (s, o = {}) => new Paragraph({ children: runs(s, o), spacing: { after: o.after ?? 100, line: 300 }, alignment: o.align });
const H1 = (s) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [r(s, { size: 30, bold: true, color: NAVY })], pageBreakBefore: true,
  border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: BLUE, space: 4 } } });
const H2 = (s) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [r(s, { size: 24, bold: true, color: NAVY })] });
const H3 = (s) => new Paragraph({ heading: HeadingLevel.HEADING_3, children: [r(s, { size: 21, bold: true, color: BLUE })] });
const B = (s, lvl = 0) => new Paragraph({ numbering: { reference: 'bul', level: lvl }, children: runs(s), spacing: { after: 60, line: 300 } });
let stepRef = 0;
const steps = (arr) => { const ref = `st${stepRef++}`; numberingConfigs.push({ reference: ref, levels: [{ level: 0, format: LevelFormat.DECIMAL, text: '%1)', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 420, hanging: 360 } }, run: { font: FONT, bold: true, color: BLUE } } }] });
  return arr.map((s) => new Paragraph({ numbering: { reference: ref, level: 0 }, children: runs(s), spacing: { after: 70, line: 300 } })); };
const numberingConfigs = [{ reference: 'bul', levels: [
  { level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 420, hanging: 280 } } } },
  { level: 1, format: LevelFormat.BULLET, text: '–', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 840, hanging: 280 } } } }] }];

const border = { style: BorderStyle.SINGLE, size: 4, color: LINE };
const borders = { top: border, bottom: border, left: border, right: border };
const cell = (s, w, o = {}) => new TableCell({ width: { size: w, type: WidthType.DXA }, borders, verticalAlign: VerticalAlign.CENTER,
  shading: o.fill ? { type: ShadingType.CLEAR, color: 'auto', fill: o.fill } : undefined, margins: { top: 70, bottom: 70, left: 110, right: 110 },
  children: String(s).split('\n').map((line) => new Paragraph({ children: runs(line, { size: o.head ? 19 : 20, bold: o.bold, color: o.head ? 'FFFFFF' : undefined }), spacing: { after: 0, line: 270 } })) });
const T = (head, rows, ratios) => { const sum = ratios.reduce((a, b) => a + b, 0); const ws = ratios.map((x) => Math.floor((W * x) / sum)); ws[ws.length - 1] += W - ws.reduce((a, b) => a + b, 0);
  return [new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: ws, rows: [
    new TableRow({ tableHeader: true, children: head.map((h, i) => cell(h, ws[i], { head: true, bold: true, fill: NAVY })) }),
    ...rows.map((row) => new TableRow({ cantSplit: true, children: row.map((c, i) => cell(c, ws[i], { bold: i === 0 })) }))] }), P('', { after: 60 })]; };
// 안내 박스: 1칸 표 + 왼쪽 굵은 색 막대 + 연한 배경 + 굵은 제목
const BOX = (title, lines, kind = 'info') => { const c = { info: [BLUE, 'EEF3FD'], warn: ['C2410C', 'FFF4EC'], tip: ['15803D', 'EEF8F1'], key: [NAVY, 'F1F3F7'] }[kind];
  return [new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: [W], rows: [new TableRow({ cantSplit: true, children: [new TableCell({ width: { size: W, type: WidthType.DXA },
    borders: { top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }, bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }, right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }, left: { style: BorderStyle.SINGLE, size: 36, color: c[0] } },
    shading: { type: ShadingType.CLEAR, color: 'auto', fill: c[1] }, margins: { top: 110, bottom: 110, left: 200, right: 160 },
    children: [new Paragraph({ children: [r(title, { bold: true, color: c[0], size: 21 })], spacing: { after: 60 } }), ...lines.map((l) => new Paragraph({ children: runs(l, { size: 20 }), spacing: { after: 40, line: 280 } }))] })] })] }), P('', { after: 80 })]; };
let figNo = 0;
const FIG = (name, caption, widthPx = 590) => { const buf = fs.readFileSync(`${IMG}/${name}.png`); const wpx = buf.readUInt32BE(16), hpx = buf.readUInt32BE(20); figNo++;
  return [new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 80, after: 40, line: 240, lineRule: LineRuleType.AUTO }, children: [new ImageRun({ type: 'png', data: buf, transformation: { width: widthPx, height: Math.round((hpx / wpx) * widthPx) }, altText: { title: caption, description: caption, name } })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 160 }, children: [r(`그림 ${figNo}. ${caption}`, { size: 18, color: GRAY })] })]; };
const SP = () => P('', { after: 40 });

// ───────────────────────── 표지
const cover = [
  P('', { after: 1400 }),
  new Paragraph({ children: [r('운영 매뉴얼 · 초보자용', { size: 22, bold: true, color: BLUE })], spacing: { after: 160 } }),
  new Paragraph({ children: [r('머니ID 구축·운영 매뉴얼', { size: 52, bold: true, color: NAVY })], spacing: { after: 120 }, border: { bottom: { style: BorderStyle.SINGLE, size: 16, color: BLUE, space: 8 } } }),
  new Paragraph({ children: [r('금융 성향 진단 웹앱을 처음부터 배포하고 운영하기까지', { size: 28, color: NAVY })], spacing: { after: 220 } }),
  P('이 문서는 머니ID(moneycode.miraeium.com)를 만들며 실제로 거친 과정을 그대로 기록한 안내서입니다. 사용한 사이트 7곳(GitHub·Vercel·Supabase·Cloudflare·Resend·가비아·Google)이 각각 무엇이고 왜 썼는지, 어떤 값을 어디에 넣었는지, 그 값이 어떤 기능을 켜는지를 웹 서비스를 처음 운영하는 분 기준으로 설명합니다.', { color: '333333' }),
  P('', { after: 300 }),
  ...T(['항목', '내용'], [
    ['문서 번호', 'MC-MAN-2026-01 · 버전 1.0'], ['작성일', '2026년 12월 5일'], ['서비스 주소', 'https://moneycode.miraeium.com'],
    ['운영 주체', '미래이음랩 · 대표 현승민 CFP'], ['대상 독자', '웹 서비스를 처음 직접 운영하는 분, 운영을 넘겨받을 담당자'], ['함께 보는 자료', '저장소 docs/setup 안내 페이지, docs/decisions.md 결정 기록']], [1, 3]),
  ...BOX('이용 시 유의사항', [
    '• 그림은 각 사이트 화면을 **이해하기 쉽게 단순화한 그림**입니다. 사이트가 업데이트되면 메뉴 이름·위치가 조금 달라질 수 있어요. 메뉴 이름이 다르면 비슷한 이름을 찾으면 됩니다.',
    '• 그림과 표의 비밀값(키·토큰)은 모두 ••••로 가렸습니다. 실제 비밀값은 **이 문서·메신저·메일에 절대 적지 마세요.**',
    '• 요금·무료 한도는 2026년 12월 기준입니다. 결제 전 각 사이트 요금 페이지에서 다시 확인하세요.'], 'warn'),
];

// ───────────────────────── 목차
const toc = [new Paragraph({ children: [r('목차', { size: 30, bold: true, color: NAVY })], pageBreakBefore: true, spacing: { after: 200 }, border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: BLUE, space: 4 } } }),
  new TableOfContents('목차', { hyperlink: true, headingStyleRange: '1-2' }),
  P('※ 목차가 비어 보이면 Word에서 목차 위를 클릭 → [필드 업데이트] → [전체 목차 업데이트]를 누르세요.', { size: 18, color: GRAY })];

// ───────────────────────── 이그제큐티브 서머리
const summary = [
  H1('이그제큐티브 서머리'),
  P('머니ID는 15문항 진단으로 금융 행동 성향 32유형 중 하나를 알려 주고, 이름·이메일을 남기면 리포트 전문을 화면과 메일로 주는 웹 서비스입니다. 아래는 이 매뉴얼 전체를 한 장으로 줄인 것입니다.'),
  H2('한눈에 보는 구조'),
  ...FIG('00-architecture', '머니ID를 이루는 서비스와 정보 흐름'),
  H2('진단 · 처방 · 액션 플랜'),
  ...T(['구분', '진단 (현재 상태)', '처방 (매뉴얼이 알려 주는 것)', '액션 플랜'], [
    ['구축', '7개 사이트 연결 완료, 정식 모드 운영 중(상태 점검 전 항목 ok)', '제3장: 같은 구성을 처음부터 다시 만드는 순서와 값', '서비스를 복제·이전할 때 제3장 순서대로'],
    ['값 관리', '환경변수 12개, DNS 레코드 5개 사용', '제4장: 값마다 출처·넣는 곳·공개 여부 총정리', '키 교체 시 제4장 표로 위치 확인'],
    ['운영', '신청자 명단이 Supabase와 구글 시트에 쌓임', '제5장: 명단 확인, 연락 규칙, 정기 점검', '주 1회 점검표 실행'],
    ['장애', '구축 중 실제 오류 10건 겪고 해결', '제6장: 증상 → 원인 → 해결 표', '문제가 생기면 /api/health부터 확인'],
    ['위험', '무료 요금제 조건·개인정보 관리 책임', '제7장: 요금제 주의점·보안 체크리스트', 'Vercel 상업 이용 조건 확인, 키 Secret 전환']], [1, 2.2, 2.4, 2]),
  H2('사용한 서비스 요약'),
  ...T(['서비스', '비유하면', '머니ID에서 맡은 일', '요금'], [
    ['GitHub', '설계도 보관 창고', '코드 저장, 바뀐 내역 기록', '무료'],
    ['Vercel', '가게 건물·점원', '사이트 실행, 비밀키 보관, 자동 배포', 'Hobby 무료 (상업 이용은 Pro, 7.1절)'],
    ['Supabase', '장부·금고', '진단 결과·신청자·동의 기록 저장', '무료(500MB, 7일 비활성 시 일시정지)'],
    ['Cloudflare Turnstile', '출입구 경비원', '로봇의 자동 신청 차단', '무료'],
    ['Resend', '우체국', '리포트 메일 발송', '무료(하루 100통·월 3,000통)'],
    ['가비아', '주소 등록소·안내판', 'miraeium.com 도메인과 DNS 관리', '도메인 연 이용료'],
    ['Google 시트 + Apps Script', '사무실 명부', '신청자 명단을 한글 표로 자동 정리', '무료'],
    ['Claude Code', '함께 일한 개발자', '기획·코드·테스트·배포·문서화', '구독 요금제']], [1.3, 1.2, 2.2, 1.8]),
];

// ───────────────────────── 제1장 기본 개념
const ch1 = [
  H1('제1장 시작 전에 알아 둘 기본 개념'),
  P('웹 서비스는 여러 회사의 서비스를 레고처럼 이어 붙여 만듭니다. 각 조각이 무슨 일을 하는지 알면, 어떤 값을 어디에 넣는지가 자연스럽게 이해됩니다.'),
  H2('1.1 웹사이트가 열리는 원리'),
  ...steps(['휴대폰 주소창에 **moneycode.miraeium.com** 을 입력합니다.', '휴대폰이 **DNS**(인터넷 전화번호부)에 “이 주소의 서버가 어디죠?”라고 묻습니다. 가비아에 등록한 기록(CNAME)이 “Vercel 서버로 가세요”라고 답합니다.', '**Vercel** 서버가 머니ID 화면을 만들어 보내 줍니다.', '진단을 마치면 Vercel이 결과를 **Supabase**(데이터베이스)에 저장하고, 신청하면 **Resend**로 메일을 보냅니다.']),
  H2('1.2 꼭 알아야 할 용어 10개'),
  ...T(['용어', '쉬운 설명', '머니ID 예시'], [
    ['도메인', '인터넷 주소. 1년 단위로 빌려 씀', 'miraeium.com (가비아에서 구입)'],
    ['하위 도메인', '도메인 앞에 이름을 붙여 만든 별도 주소. 추가 비용 없음', 'moneycode.miraeium.com'],
    ['DNS 레코드', '“이 주소는 어디로 가라”는 안내 한 줄', 'CNAME moneycode → cname.vercel-dns.com'],
    ['서버 / 클라이언트', '서버 = 일을 처리하는 컴퓨터(Vercel) / 클라이언트 = 사용자의 휴대폰·브라우저', '채점·저장은 서버에서만 함'],
    ['데이터베이스(DB)', '정보를 표 형태로 저장하는 곳', 'Supabase의 leads·responses 표'],
    ['API', '프로그램끼리 정보를 주고받는 창구 주소', '/api/send-report (리포트 신청 접수)'],
    ['API 키', '그 창구를 쓸 자격을 증명하는 비밀 열쇠', 'RESEND_API_KEY'],
    ['환경변수', '코드 밖에 따로 보관하는 설정값·열쇠. Vercel에 저장', 'MAIL_FROM, TURNSTILE_SECRET_KEY'],
    ['배포(Deploy)', '바뀐 코드를 실제 사이트에 반영하는 일', 'GitHub main에 올리면 Vercel이 자동 배포'],
    ['토큰', '특정 용도로만 쓰는 짧은 열쇠', '구글 시트 전용 SHEETS_EXPORT_TOKEN']], [1.1, 2.4, 2.2]),
  H2('1.3 공개값과 비밀값'),
  P('이 매뉴얼에서 가장 중요한 구분입니다. 값마다 “남이 봐도 되는가”가 정해져 있습니다.'),
  ...T(['구분', '뜻', '이름 규칙', '예시'], [
    ['공개값', '사용자 브라우저에 보내도 안전한 값', 'NEXT_PUBLIC_ 으로 시작', '사이트 주소, Turnstile Site Key'],
    ['비밀값', '서버만 알아야 하는 값. 새면 남이 DB를 지우거나 메일을 보낼 수 있음', 'NEXT_PUBLIC_ 을 절대 붙이지 않음', 'Supabase Secret key, Resend 키, Turnstile Secret Key, HMAC 비밀값, 시트 토큰']], [0.9, 2.4, 1.6, 2.2]),
  ...BOX('왜 NEXT_PUBLIC_ 이 중요한가요?', ['머니ID가 쓰는 Next.js는 이름이 **NEXT_PUBLIC_** 으로 시작하는 값을 화면 코드에 넣어 사용자에게 보냅니다. 그래서 비밀값에 이 접두사를 붙이면 누구나 볼 수 있게 됩니다. Vercel이 NEXT_PUBLIC_ 변수를 저장할 때 경고를 띄우는 것도 이 때문입니다(공개값이면 무시해도 됨).'], 'key'),
];

// ───────────────────────── 제2장 서비스별 특성
const svc = (name, def, role, why, feats, price, caution) => [H2(name), P(def),
  ...T(['항목', '내용'], [['머니ID에서 맡은 일', role], ['이 서비스를 고른 이유', why], ['사용한 기능', feats], ['요금(2026.12 기준)', price], ['주의할 점', caution]], [1.2, 4])];
const ch2 = [
  H1('제2장 사용한 서비스별 특성과 사용 이유'),
  P('각 서비스를 “무엇인가 → 머니ID에서 맡은 일 → 고른 이유 → 실제로 쓴 기능 → 요금 → 주의할 점” 순서로 정리했습니다.'),
  ...svc('2.1 GitHub — 코드 보관 창고', 'GitHub는 프로그램 코드를 저장하고, 누가 언제 무엇을 바꿨는지 기록하는 서비스입니다. 문서의 “변경 내용 추적”을 코드 전체에 적용한 것과 비슷합니다.',
    '머니ID 코드 전체를 miraeium/practice 저장소에 보관. main 브랜치가 실제 사이트의 원본',
    '세계에서 가장 널리 쓰여 Vercel·Claude Code와 바로 연결됨. 변경 이력이 남아 문제가 생기면 이전 상태로 되돌릴 수 있음',
    '저장소(Repository), 브랜치(작업용 사본), 커밋(변경 기록), GitHub App 설치(Claude가 저장소에 접근하도록 허락)',
    '개인 사용 무료', '비밀값을 코드에 적어 올리면 기록에 영원히 남음 → 비밀값은 항상 Vercel 환경변수에만'),
  ...svc('2.2 Vercel — 사이트가 돌아가는 서버', 'Vercel은 웹사이트 코드를 받아 인터넷에서 24시간 실행해 주는 호스팅 서비스입니다. 머니ID가 쓰는 Next.js를 만든 회사라 궁합이 가장 좋습니다.',
    '사이트 실행, 채점·리포트 조립 등 서버 기능(API) 실행, 비밀값 보관(환경변수), GitHub에 코드가 올라오면 자동 배포',
    '서버를 직접 관리할 필요가 없고, 서울 리전(icn1)에서 실행 가능해 한국 사용자에게 빠름. GitHub 연결만으로 배포 자동화',
    'Import Git Repository(첫 배포), Environment Variables(비밀값 보관), Domains(내 주소 연결), Deployments → Redeploy(설정 반영), Sensitive 변수(저장 후 값 숨김)',
    'Hobby 무료. 단, Hobby는 개인·비상업 용도로 제한(7.1절)', '환경변수를 바꾼 뒤에는 반드시 Redeploy해야 반영됨. Supabase 자동 연동이 만든 변수(SUPABASE_…, POSTGRES_…)는 머니ID 전용 이름(MONEYCODE_…)과 헷갈리지 않게 주의'),
  ...svc('2.3 Supabase — 데이터베이스(장부·금고)', 'Supabase는 PostgreSQL이라는 데이터베이스를 웹에서 쉽게 쓰게 해 주는 서비스입니다. 엑셀처럼 표를 보고, SQL이라는 명령어로 표를 만들 수 있습니다.',
    '진단 결과(responses), 신청자·동의 기록(leads), 메일 발송 기록(email_logs), 과다 요청 차단 기록(rate_limit_events) 저장',
    '서울 리전 제공(개인정보가 국내 서버에 저장), 무료로 시작 가능, 보안 기능(RLS)이 기본 제공',
    'SQL Editor(표·함수 설치), Table Editor(데이터 보기), API Keys(Secret key 발급), RLS(행 단위 보안: 외부에서 표를 직접 읽지 못하게 잠금)',
    '무료: 프로젝트당 DB 500MB, 활성 프로젝트 2개. **일주일간 활동이 너무 적으면 일시정지**', 'Secret key는 모든 권한을 가진 열쇠 → 서버(Vercel)에만. 프로젝트가 2개 이상이면 주소(dnsm… 등)로 구분해 엉뚱한 곳에 넣지 않기'),
  ...svc('2.4 Cloudflare Turnstile — 로봇 차단', 'Turnstile은 “사람인지 확인”해 주는 무료 서비스입니다. 신호등 사진을 고르는 CAPTCHA와 달리 대부분 사용자는 아무것도 누르지 않아도 자동으로 통과합니다.',
    '리포트 신청·연락처 입력 전에 사람인지 확인 → 프로그램이 가짜 이메일로 대량 신청하거나 메일을 남발하는 것을 막음',
    '무료, 사용자 불편이 거의 없음, 개인정보를 적게 수집. Cloudflare 계정만 있으면 도메인을 옮기지 않아도 사용 가능',
    'Widget(확인 상자) 생성, Hostname(이 위젯을 쓸 수 있는 주소) 등록, Site Key(공개)·Secret Key(비밀) 발급, Rotate(비밀키 재발급)',
    '무료', 'Hostname에 실제 주소(moneycode.miraeium.com)가 없으면 확인 상자가 오류를 냄. Secret Key가 화면 캡처 등으로 노출되면 Rotate로 교체'),
  ...svc('2.5 Resend — 메일 발송', 'Resend는 프로그램이 자동으로 메일을 보내게 해 주는 서비스입니다. 개인 Gmail로 자동 발송하면 하루 한도가 낮고 스팸 처리되기 쉬워 전문 발송 서비스를 씁니다.',
    '신청자에게 리포트 메일 발송(발신: 머니ID <report@moneycode.miraeium.com>), 발송 결과 기록',
    '개발자용으로 설정이 간단하고 무료 한도가 충분. 내 도메인으로 보내 신뢰도가 높음',
    'Domains(발신 도메인 인증: SPF·DKIM), API Keys(Sending access 권한만 가진 키), Logs(발송 기록), 지역 Tokyo 선택',
    '무료: 하루 100통, 월 3,000통', '도메인 인증(Verified) 전에는 남에게 메일이 가지 않음. 하루 100통을 넘기면 발송 실패 → 신청이 늘면 유료 전환 검토'),
  ...svc('2.6 가비아 — 도메인과 DNS', '가비아는 도메인(인터넷 주소)을 사고 관리하는 국내 업체입니다. DNS 관리툴에서 “이 주소는 어디로 가라”는 기록을 넣습니다.',
    'miraeium.com 도메인 보유. 하위 주소 moneycode를 Vercel로 연결(CNAME), Resend 메일 인증 기록(MX·TXT), 메일 정책(DMARC) 등록',
    '이미 보유한 도메인의 관리처. 루트(miraeium.com)는 향후 홈페이지용으로 비워 두고 하위 도메인만 사용',
    'DNS 관리툴 → 레코드 추가(CNAME·MX·TXT), 호스트 입력 시 .miraeium.com 앞부분만',
    '도메인 연 이용료(가비아 기준)', '기존 레코드는 지우지 않고 “추가”만. 반영까지 몇 분~최대 몇 시간. 휴대폰은 이전에 실패한 기록을 잠시 기억해(DNS 캐시) 늦게 열릴 수 있음'),
  ...svc('2.7 Google 시트 + Apps Script — 운영자 명부', 'Apps Script는 구글 시트에 붙어서 자동으로 일하는 작은 프로그램입니다. 정해진 시간마다 실행되도록 예약(트리거)할 수 있습니다.',
    '15분마다 머니ID 서버에서 신청자 명단을 받아 한글 칸 이름으로 시트에 정리. 연락상태·메모 칸 제공',
    'Supabase 화면은 영문이고 휴대폰에서 보기 어려움. 구글 시트는 익숙하고 휴대폰 앱으로도 편하게 확인 가능',
    'Apps Script 편집기, 사용자 메뉴(머니ID), 스크립트 속성(토큰 보관), 시간 기반 트리거(15분 자동 실행), UrlFetchApp(서버에 요청)',
    '무료(개인 구글 계정 한도 내)', '시트에 개인정보가 담김 → 공유 금지, 2단계 인증. 개인정보처리방침에 Google LLC를 처리 위탁처로 추가함'),
  ...svc('2.8 Claude Code — 함께 일한 AI 개발자', 'Claude Code는 대화로 지시하면 기획 문서 작성, 코드 작성, 테스트, GitHub 업로드까지 수행하는 AI 개발 도구입니다.',
    'Phase 0~7 기획·콘텐츠·코드 구현·테스트·배포 보조, 설정 안내 페이지와 이 매뉴얼 작성',
    '혼자서도 전문 개발팀 수준의 절차(결정 기록·테스트·보안 점검)를 따라 진행 가능',
    'GitHub 저장소 연결, 클라우드 작업 공간, 안내 페이지(artifact) 발행',
    'Claude 구독 요금제', '비밀값은 Claude 채팅에도 보내지 않음(설정 화면에 직접 붙여넣기). 결과물은 사람이 최종 확인'),
];

// ───────────────────────── 제3장 단계별 구축
const uses = (lines) => BOX('이 단계에서 쓰는 기능', lines, 'info');
const ch3 = [
  H1('제3장 단계별 구축 과정'),
  P('실제로 진행한 순서입니다. 처음부터 다시 만든다면 이 순서를 그대로 따르면 됩니다. 각 절은 “목적 → 쓰는 기능 → 따라 하기 → 그림 → 확인” 순서로 되어 있습니다.'),
  ...T(['순서', '단계', '사이트', '소요', '결과물'], [
    ['1', 'GitHub 저장소 연결', 'GitHub', '10분', 'Claude가 코드를 올릴 수 있음'], ['2', '첫 배포', 'Vercel', '10분', 'moneycode-seven.vercel.app'],
    ['3', 'DB 만들기·표 설치', 'Supabase', '20분', '표 4개·함수 3개, Secret key'], ['4', '로봇 차단 키', 'Cloudflare', '10분', 'Site Key·Secret Key'],
    ['5', '환경변수 입력', 'Vercel', '15분', '사이트가 DB·Turnstile과 연결'], ['6', '내 주소 연결', '가비아 + Vercel', '20분', 'moneycode.miraeium.com'],
    ['7', '메일 발송 준비', 'Resend + 가비아', '30분~수 시간', '발신 도메인 Verified, API 키'], ['8', '정식 모드 전환·점검', 'Vercel', '10분', '/api/health 전 항목 ok'],
    ['9', '명단 자동 동기화', 'Vercel + Google', '15분', '구글 시트 신청자 명단']], [0.6, 1.8, 1.4, 1, 2.4]),

  H2('3.1 GitHub 저장소 연결'),
  P('**목적**: Claude Code가 만든 코드를 내 GitHub 저장소(miraeium/practice)에 올릴 수 있게 허락합니다.'),
  ...uses(['GitHub App 설치: 외부 서비스(Claude)에 “이 저장소만” 접근 권한을 주는 기능. 모든 저장소가 아니라 선택한 저장소만 허락할 수 있어 안전합니다.']),
  ...steps(['github.com 가입·로그인 → 새 저장소 **practice** 생성(Private 권장)', 'Claude 앱 설치 화면에서 **Only select repositories** 선택(그림 ①)', '저장소 목록에서 **miraeium/practice** 선택(②) → **Install**(③)']),
  ...FIG('01-github-app', 'GitHub에 Claude 앱 설치 — 저장소 하나만 허락'),
  ...BOX('확인', ['저장소에 docs·content·app 폴더가 보이면 연결 성공입니다. 커밋 메시지는 “phase-N: 요약” 형식으로 남습니다.'], 'tip'),

  H2('3.2 Vercel 첫 배포'),
  P('**목적**: GitHub의 코드를 인터넷에서 실제로 열리는 사이트로 만듭니다.'),
  ...uses(['Import Git Repository: GitHub 저장소를 Vercel 프로젝트로 가져오는 기능. 연결 후에는 main 브랜치에 코드가 올라올 때마다 자동으로 새 버전이 배포됩니다.', 'Framework Preset: Next.js를 자동 인식해 빌드 방법을 정해 줍니다. 서울 리전(icn1)은 저장소의 vercel.json에 이미 지정돼 있습니다.']),
  ...steps(['vercel.com → **Continue with GitHub**로 가입', '**Add New → Project** → 저장소 목록에서 practice 옆 **Import**(①)', 'Project Name을 **moneycode**로(②) → **Deploy**(③)', '1~2분 뒤 moneycode-seven.vercel.app 주소가 생깁니다.']),
  ...FIG('11-vercel-import', 'Vercel에서 GitHub 저장소 가져오기'),

  H2('3.3 Supabase 데이터베이스 만들기'),
  P('**목적**: 진단 결과와 신청자 정보를 안전하게 저장할 표를 만들고, 사이트가 DB에 접속할 열쇠(Secret key)를 받습니다.'),
  ...uses(['New project: 독립된 데이터베이스 하나를 만듭니다. 지역(Region)을 서울로 골라 개인정보를 국내 서버에 둡니다.', 'SQL Editor: 표·함수를 만드는 명령(SQL)을 실행하는 창. 머니ID 설치 SQL은 표 4개·함수 3개를 만들고 모든 표에 RLS를 켭니다.', 'RLS(Row Level Security): 외부에서 표를 직접 읽거나 쓰지 못하게 잠그는 기능. 머니ID는 서버만 Secret key로 접근합니다.']),
  H3('① 프로젝트 만들기'),
  ...steps(['supabase.com → GitHub로 가입 → **New project**', 'Project name **moneycode**(②), Database Password는 **Generate**로 만들어 안전한 곳에 보관(③)', 'Region **Northeast Asia (Seoul)**(④) → **Create new project**(⑤) → 1~2분 대기']),
  ...FIG('02-supabase-new', 'Supabase 새 프로젝트 — 이름·비밀번호·서울 리전'),
  H3('② 표 설치(SQL 실행)'),
  ...steps(['왼쪽 메뉴 **SQL Editor**(①) → **+ New query**(②)', '설치 안내 페이지(docs/setup/db-install.html)의 **처음 설치 SQL**을 복사해 붙여넣기(③). 맨 아래 줄이 notify pgrst, \'reload schema\'; 인지 확인', '**Run**(④)', '확인 SQL을 실행해 **7줄**(표 4개 RLS 켜짐 + 함수 3개)이 나오면 완료(⑤)']),
  ...FIG('03-supabase-sql', 'SQL Editor에서 설치 SQL 실행과 확인 결과 7줄'),
  ...BOX('7줄이 다 안 나오면', ['설치가 중간에 멈춘 경우입니다(예: 표는 있는데 함수가 없음 → 사이트에서 PGRST202 오류). 실제 사용자 데이터가 없을 때만 **초기화+재설치 SQL**을 실행하고 다시 확인하세요.'], 'warn'),
  H3('③ 접속 정보 복사'),
  ...steps(['**Project Settings → API Keys**', '**Project URL**(②) → Vercel의 MONEYCODE_SUPABASE_URL', '**Secret keys**의 **Reveal → Copy**(③) → Vercel의 MONEYCODE_SUPABASE_SERVICE_ROLE_KEY (Publishable key는 쓰지 않음)']),
  ...FIG('04-supabase-keys', 'API Keys — Project URL과 Secret key 위치'),

  H2('3.4 Cloudflare Turnstile 키 만들기'),
  P('**목적**: 신청 버튼 앞에 보이지 않는 “사람 확인”을 붙여 로봇의 가짜 신청을 막습니다.'),
  ...uses(['Widget: 사이트에 넣는 확인 상자 설정 묶음', 'Hostname: 이 위젯을 써도 되는 사이트 주소 목록. 여기 없는 주소에서는 작동하지 않음', 'Widget Mode Managed: 위험도가 낮으면 자동 통과, 의심스러울 때만 체크 상자 표시', 'Site Key(공개)는 화면에, Secret Key(비밀)는 서버에서 결과를 검증할 때 사용']),
  ...steps(['dash.cloudflare.com 가입(무료) → 왼쪽 **Turnstile**(①) → **Add widget**', 'Widget name **moneycode**(②)', 'Hostname에 **moneycode.miraeium.com**과 **moneycode-seven.vercel.app** 추가(③)', 'Mode **Managed**(④), Pre-clearance **No** → **Create**(⑤)']),
  ...FIG('06-turnstile-add', 'Turnstile 위젯 만들기 — 이름·주소·모드'),
  ...FIG('07-turnstile-keys', '발급된 Site Key와 Secret Key의 쓰임'),

  H2('3.5 Vercel 환경변수 입력'),
  P('**목적**: 앞에서 받은 주소·열쇠를 사이트에 알려 줍니다. 코드에는 비밀값을 적지 않고 Vercel에만 보관합니다.'),
  ...uses(['Environment Variables: 이름(Key)과 값(Value)을 저장하면 서버가 실행될 때 읽어 갑니다.', 'Environments: Production(실제 사이트)·Preview(시험 배포)·Development(개발) 중 어디에 적용할지 선택', 'Sensitive: 저장 후 값을 다시 볼 수 없게 숨기는 옵션(비밀값에 켜기)', 'Redeploy: 저장한 값을 반영하려면 다시 배포해야 함']),
  ...steps(['moneycode 프로젝트 → **Settings → Environment Variables**(①)', 'Key에 이름(②), Value에 값(③) 붙여넣기 — 이름은 제4장 표에서 **복사해 붙여넣기**(오타 방지)', 'Environments **Production·Preview**(④), 비밀값이면 **Sensitive** 켜기(⑤) → **Save**(⑥)', '모두 넣은 뒤 **Deployments → 맨 위 ⋯ → Redeploy**']),
  ...FIG('12-vercel-env', '환경변수 입력 화면'),
  ...FIG('13-vercel-redeploy', '값을 반영하는 Redeploy'),
  ...BOX('Key 칸이 빨갛게 되며 저장이 안 될 때', ['이름에 공백·한글·특수문자가 섞였거나 앞뒤에 빈칸이 있는 경우입니다. 이름은 영문 대문자·숫자·밑줄(_)만 가능합니다. 제4장 표의 이름을 그대로 복사하세요.'], 'warn'),

  H2('3.6 내 주소(moneycode.miraeium.com) 연결'),
  P('**목적**: vercel.app 대신 내 도메인 주소로 사이트를 엽니다. miraeium.com 자체는 향후 홈페이지용으로 비워 두고 하위 주소만 씁니다.'),
  ...uses(['Vercel Domains: 프로젝트에 내 주소를 등록하면 Vercel이 넣어야 할 DNS 값(CNAME)과 보안 인증서(https)를 자동으로 준비합니다.', '가비아 CNAME 레코드: “moneycode라는 하위 주소는 Vercel 서버로 가라”는 안내 한 줄']),
  ...steps(['Vercel **Settings → Domains**(①) → **moneycode.miraeium.com** 입력(②) → **Add Domain**(③). www 리디렉트는 추가하지 않음', '화면의 CNAME 값(④)을 확인(보통 cname.vercel-dns.com.)', '가비아 **DNS 관리툴 → miraeium.com 설정 → 레코드 추가** → 타입 CNAME, 호스트 **moneycode**, 값 cname.vercel-dns.com. → **저장**', '몇 분~1시간 뒤 Vercel에서 **Valid**로 바뀌면 완료']),
  ...FIG('14-vercel-domain', 'Vercel에 내 주소 추가와 CNAME 값'),

  H2('3.7 Resend 메일 발송 준비'),
  P('**목적**: report@moneycode.miraeium.com 이름으로 메일을 보내고, 받는 쪽(Gmail·네이버)이 “진짜 이 도메인에서 보낸 메일”임을 확인할 수 있게 합니다.'),
  ...uses(['Domain 인증: Resend가 알려 주는 DNS 기록 3개를 가비아에 넣으면 소유를 확인합니다.', 'SPF(TXT): 이 도메인 이름으로 메일을 보낼 수 있는 서버 목록', 'DKIM(TXT): 메일마다 붙는 전자 서명(위조 방지)', 'MX: 반송 메일을 받을 곳', 'DMARC(TXT): SPF·DKIM 검사에 실패한 메일을 어떻게 할지 정책. p=none은 “관찰만”', 'API Key(Sending access): 메일 보내기만 가능한 제한된 열쇠']),
  ...steps(['resend.com 가입 → **Domains → Add Domain** → **moneycode.miraeium.com**, Region **Tokyo** → Add', '화면의 레코드 3개(MX 1·TXT 2)와 DMARC 1개를 가비아에 추가(아래 가비아 그림의 표). 호스트는 Resend의 Name에서 .miraeium.com 앞부분만', 'Resend에서 **Verify DNS Records** → 전부 **Verified**가 되면 완료(수 분~수 시간)', '**API Keys → Create API Key** → Permission **Sending access**, Domain moneycode.miraeium.com → 키 복사 → Vercel **RESEND_API_KEY**']),
  ...FIG('08-resend-domain', 'Resend 발신 도메인 인증 — 넣어야 할 기록과 Verified 상태'),
  ...FIG('10-gabia-dns', '가비아 DNS에 추가한 레코드 5개 전체'),
  ...FIG('09-resend-apikey', 'Resend API 키 만들기 — 보내기 전용 권한'),
  ...BOX('“_dmarc 호스트에 moneycode가 안 들어갔는데 괜찮나요?”', ['DMARC 호스트는 **_dmarc.moneycode** 가 맞습니다. 가비아가 뒤에 .miraeium.com을 자동으로 붙여 최종적으로 _dmarc.moneycode.miraeium.com이 됩니다. _dmarc만 넣으면 miraeium.com 전체에 적용되므로, 홈페이지 메일 정책과 섞이지 않게 하위 주소용으로 넣습니다.'], 'key'),

  H2('3.8 정식 모드 전환과 상태 점검'),
  P('**목적**: 테스트 링크 모드(이메일 없이 운영)를 끄고 정식 모드(이메일 발송)로 바꾼 뒤, 모든 연결이 정상인지 한 번에 확인합니다.'),
  ...uses(['/api/health: 머니ID에 만들어 둔 상태 점검 주소. 비밀값은 보여 주지 않고 “준비됐는지”만 알려 줍니다. 빠진 변수가 있으면 이름만 표시합니다.']),
  ...steps(['Vercel 환경변수 정리: RESEND_API_KEY·MAIL_FROM **추가**, NEXT_PUBLIC_SITE_URL을 https://moneycode.miraeium.com으로 **수정**, MONEYCODE_PREVIEW **삭제** → Redeploy', '브라우저로 **moneycode.miraeium.com/api/health** 열기', 'env·db·functions가 **ok**, preview가 **false**면 정식 모드', '휴대폰으로 진단 → 결과 직전 신청 화면에서 이름·이메일 입력 → 메일 도착(받은편지함·프로모션·스팸함) 확인']),
  ...FIG('15-health', '상태 점검 결과 읽는 법'),

  H2('3.9 신청자 명단 구글 시트 자동 동기화'),
  P('**목적**: 영문인 Supabase 대신 익숙한 구글 시트에서 한글 칸 이름으로 신청자 명단을 봅니다. 15분마다 자동으로 새로 고쳐집니다.'),
  ...uses(['읽기 전용 내보내기 주소(/api/export/leads): 시트 전용 토큰이 맞을 때만 명단을 줍니다. Supabase Secret key는 구글로 보내지 않습니다.', 'Apps Script 스크립트 속성: 토큰을 코드가 아닌 별도 금고에 저장', '시간 기반 트리거: 15분마다 자동 실행', '항목 안내 시트: 시트 칸 ↔ 동의서 항목 ↔ Supabase 영문 칸 대조표']),
  ...steps(['안내 페이지(docs/setup/sheets-sync.html)에서 **토큰 새로 만들기 → 복사**', 'Vercel 환경변수 **SHEETS_EXPORT_TOKEN**(Production, Sensitive) → Redeploy → /api/health에 "sheetsExport":true 확인', 'sheets.new로 새 시트 **머니ID 신청자 (비공개)** → **확장 프로그램 → Apps Script**(①②) → 코드 붙여넣기·저장(③)', '시트 새로고침 → 메뉴 **머니ID**(④) → **토큰 설정**(⑤) → 권한 승인 → **지금 동기화**(⑥) → **자동 동기화 켜기**']),
  ...FIG('16-sheets-appsscript', 'Apps Script 열기와 머니ID 메뉴'),
  ...FIG('17-sheets-auth', '처음 한 번 나오는 권한 승인 화면 — 고급 → 이동 → 허용'),
  ...FIG('18-sheets-result', '동기화된 신청자 시트 — 동의 칸과 운영자 메모 칸'),
];

// ───────────────────────── 제4장 값 총정리
const ch4 = [
  H1('제4장 값 총정리 — 무엇을, 어디서 얻어, 어디에 넣나'),
  H2('4.1 Vercel 환경변수 전체 목록'),
  P('모두 Vercel → moneycode → Settings → Environment Variables에 넣습니다. **공개**는 브라우저에 보여도 되는 값, **비밀**은 Sensitive를 켜고 아무에게도 알려 주지 않는 값입니다.'),
  ...T(['이름(Key)', '구분', '어디서 얻나', '켜는 기능'], [
    ['NEXT_PUBLIC_SITE_URL', '공개', '직접 입력: https://moneycode.miraeium.com', '메일 속 링크·공유 링크·수신거부 링크의 기준 주소'],
    ['NEXT_PUBLIC_TURNSTILE_SITE_KEY', '공개', 'Cloudflare Turnstile 위젯 Site Key', '화면에 사람 확인 상자 표시'],
    ['TURNSTILE_SECRET_KEY', '비밀', 'Cloudflare Turnstile 위젯 Secret Key', '서버에서 사람 확인 결과 검증'],
    ['MONEYCODE_SUPABASE_URL', '공개*', 'Supabase API Keys/Data API의 Project URL', 'DB 접속 주소'],
    ['MONEYCODE_SUPABASE_SERVICE_ROLE_KEY', '비밀', 'Supabase API Keys의 Secret key', 'DB 읽기·쓰기(서버 전용 전권 열쇠)'],
    ['APP_HMAC_SECRET', '비밀', '안내 페이지에서 무작위 생성(32자 이상)', '수신거부 링크 서명, IP·이메일을 원문 대신 암호화 저장'],
    ['RESEND_API_KEY', '비밀', 'Resend API Keys(Sending access)', '리포트 메일 발송'],
    ['MAIL_FROM', '공개', '직접 입력: 머니ID <report@moneycode.miraeium.com>', '메일 보낸 사람 표시'],
    ['SHEETS_EXPORT_TOKEN', '비밀', '시트 안내 페이지에서 무작위 생성', '구글 시트가 명단을 읽어 갈 때 확인'],
    ['MONEYCODE_PREVIEW', '없음', '테스트 기간에만 1', '테스트 링크 모드. 정식 운영에서는 없어야 함'],
    ['SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY 등', '자동', 'Vercel–Supabase 자동 연동이 만든 값', '머니ID는 MONEYCODE_ 값을 먼저 사용. 다른 프로젝트를 가리킬 수 있으니 헷갈리지 않기']], [3.1, 0.6, 1.9, 1.9]),
  P('* Project URL은 비밀은 아니지만 굳이 공개할 필요는 없는 값입니다.', { size: 18, color: GRAY }),
  H2('4.2 가비아 DNS 레코드 전체 목록'),
  ...T(['타입', '호스트', '값/위치', '기능'], [
    ['CNAME', 'moneycode', 'cname.vercel-dns.com.', '사이트 주소 연결(Vercel)'],
    ['MX (우선순위 10)', 'send.moneycode', 'feedback-smtp.ap-northeast-1.amazonses.com', '메일 반송 처리(Resend)'],
    ['TXT', 'send.moneycode', 'v=spf1 include:amazonses.com ~all', 'SPF: 발송 서버 허가'],
    ['TXT', 'resend._domainkey.moneycode', 'Resend 화면의 긴 p=… 값 그대로', 'DKIM: 전자 서명'],
    ['TXT', '_dmarc.moneycode', 'v=DMARC1; p=none; rua=mailto:miraeium@gmail.com', 'DMARC: 인증 실패 메일 정책·보고서 수신']], [1.1, 1.8, 3, 1.6]),
  H2('4.3 사이트별 “어디에 무엇이 있나” 지도'),
  ...T(['사이트', '자주 가는 메뉴', '거기서 하는 일'], [
    ['Vercel', 'Settings → Environment Variables / Domains, Deployments', '값 넣기·바꾸기, 주소 상태, 다시 배포, 오류 로그(Logs)'],
    ['Supabase', 'Table Editor → leads, SQL Editor, Project Settings → API Keys', '명단 보기, SQL 실행, 키 확인·재발급'],
    ['Cloudflare', 'Turnstile → moneycode → Settings', 'Hostname 추가, Secret Key Rotate, 통계(Analytics)'],
    ['Resend', 'Domains, API Keys, Logs', '도메인 인증 상태, 키 관리, 메일 발송 기록·실패 이유'],
    ['가비아', 'My가비아 → DNS 관리툴 → miraeium.com 설정', 'DNS 레코드 추가·확인'],
    ['Google 시트', '머니ID 메뉴, 동기화 기록 시트', '수동 동기화, 자동 동기화 켜기/끄기, 토큰 교체']], [1, 2.4, 2.6]),
];

// ───────────────────────── 제5장 운영
const ch5 = [
  H1('제5장 운영 가이드'),
  H2('5.1 사용자 흐름(현재)'),
  ...steps(['랜딩에서 **진단 시작** → 15문항 응답', '**결과가 준비됐어요** 화면: 이름·이메일(필수), 휴대폰 번호와 연락 목적(선택), 필수 동의 2개, 선택 동의', '신청 → 리포트 전문이 화면에 바로 열리고 같은 내용이 메일로 발송', '**건너뛰고 결과 요약 보기**를 누르면 요약 화면. 요약 화면에서도 언제든 신청 가능', '메일 하단 **수신거부** 링크 → /unsubscribe에서 확인 버튼 → 자동 처리']),
  H2('5.2 신청자 명단 확인'),
  ...T(['방법', '장점', '언제'], [
    ['구글 시트(권장)', '한글 칸, 휴대폰 앱으로 편함, 메모 가능', '평소 확인·상담 연락'],
    ['Supabase Table Editor → leads', '원본 데이터, 동의 시각(…_at) 확인 가능', '동의 증빙이 필요할 때'],
    ['Supabase SQL Editor', '조건 검색(예: 상담 동의자만)', '통계·특정 조건 목록']], [1.6, 2.6, 1.8]),
  H2('5.3 연락할 때 지켜야 할 규칙'),
  ...BOX('동의한 목적으로만 연락합니다', [
    '• **1:1 재무상담 연락 동의 = 동의**인 분만 상담 전화·문자. 상담에서는 보험 등 금융상품 안내가 가능하다고 동의서에 밝혔습니다(D-21).',
    '• **광고 문자 수신 동의 = 동의**인 분에게만 광고 문자. 문자 앞에 (광고) 표기, 밤 9시~아침 8시 발송 금지.',
    '• 이메일 광고는 **이메일 광고 수신 동의 = 동의**인 분만. 제목에 (광고), 본문에 수신거부 링크와 발신자 정보.',
    '• 진단 화면·리포트·메일 본문에는 여전히 특정 상품 권유를 넣지 않습니다.'], 'key'),
  H2('5.4 코드가 바뀔 때(배포 흐름)'),
  ...steps(['Claude Code에 수정 요청 → 테스트 통과 확인', 'GitHub **main**에 올라가면 Vercel이 자동 배포(1~2분)', 'Vercel Deployments에서 **Ready** 확인 → 사이트에서 직접 확인', '문제가 있으면 Vercel Deployments에서 이전 배포를 **Instant Rollback**(즉시 되돌리기)']),
  H2('5.5 정기 점검표'),
  ...T(['주기', '점검 항목', '어디서'], [
    ['매주', '/api/health 전 항목 ok인지', '브라우저'],
    ['매주', '동기화 기록 시트 B1이 “동기화 완료”인지', '구글 시트'],
    ['매주', '메일 발송 실패(Failed)가 있는지', 'Resend → Logs'],
    ['매월', 'Resend 발송량이 한도(하루 100·월 3,000)에 가까운지', 'Resend → Usage'],
    ['매월', 'Supabase DB 용량(500MB)·일시정지 경고 메일', 'Supabase → Usage, 메일함'],
    ['분기', '안 쓰는 키·프로젝트 정리, 비밀값 교체 검토', '각 사이트'],
    ['방침 변경 시', '개인정보처리방침 7일 전 공지', '사이트 /privacy']], [1, 3, 1.6]),
  H2('5.6 비밀값이 새었을 때(키 교체)'),
  ...T(['값', '새로 받는 곳', '바꿀 곳'], [
    ['Turnstile Secret Key', 'Cloudflare 위젯 → Rotate', 'Vercel TURNSTILE_SECRET_KEY → Redeploy'],
    ['Supabase Secret key', 'Supabase API Keys → 새 Secret key 만들고 옛 키 삭제', 'Vercel MONEYCODE_SUPABASE_SERVICE_ROLE_KEY → Redeploy'],
    ['Resend 키', 'Resend API Keys → 새 키 만들고 옛 키 삭제', 'Vercel RESEND_API_KEY → Redeploy'],
    ['시트 토큰', '시트 안내 페이지에서 새로 생성', 'Vercel SHEETS_EXPORT_TOKEN → Redeploy, 시트 메뉴 → 토큰 설정'],
    ['APP_HMAC_SECRET', '안내 페이지에서 새로 생성', 'Vercel → Redeploy (주의: 이미 보낸 메일의 수신거부 링크가 무효가 되므로 꼭 필요할 때만)']], [1.4, 2.4, 2.6]),
];

// ───────────────────────── 제6장 문제 해결
const ch6 = [
  H1('제6장 문제 해결 — 실제로 겪은 사례'),
  P('구축 중 실제로 일어난 문제와 해결 방법입니다. 문제가 생기면 먼저 **/api/health**를 열어 어느 부분이 문제인지 좁히세요.'),
  ...T(['증상', '원인', '해결'], [
    ['SQL은 “성공”인데 확인 결과가 7줄이 안 됨(사이트에서 PGRST202)', '설치 SQL이 중간에 멈춰 함수가 일부 빠짐', '초기화+재설치 SQL 실행(맨 아래 notify pgrst 줄 확인) → 확인 SQL 다시'],
    ['Supabase 프로젝트가 두 개라 헷갈림', 'Vercel 자동 연동이 다른 프로젝트(bhlf…)를 연결', '머니ID 전용 이름 MONEYCODE_SUPABASE_* 에 moneycode 프로젝트(dnsm…) 값을 넣음. 앱은 이 값을 먼저 사용'],
    ['NEXT_PUBLIC 변수 저장 시 경고', 'Vercel이 “브라우저에 노출된다”고 알림', 'Site Key·사이트 주소 같은 공개값이면 그대로 저장. 비밀값이면 이름을 바꿔야 함'],
    ['AI Gateway API 키를 넣어야 하나 헷갈림', 'Vercel의 다른 기능(AI Gateway) 화면', '머니ID는 쓰지 않음. 만든 키가 있으면 삭제'],
    ['Turnstile “Hostname” 오류', '위젯에 현재 사이트 주소가 등록되지 않음', 'Turnstile → moneycode → Settings → Hostname에 주소 추가'],
    ['Resend 레코드가 계속 Pending', 'DNS 반영 지연 또는 호스트 입력 실수', '가비아 호스트가 .miraeium.com 앞부분만인지 확인, 몇 시간 대기 후 Verify 다시'],
    ['/api/health에 "missingEnv":["MAIL_FROM"]', '정식 모드에 필요한 변수 누락', 'Vercel에 MAIL_FROM 추가 → Redeploy'],
    ['PC에선 열리는데 휴대폰에서 moneycode.miraeium.com이 안 열림', '휴대폰이 연결 전 “없는 주소” 기록을 잠시 기억(DNS 캐시)', '와이파이↔데이터 전환, 비행기 모드 껐다 켜기, 다른 브라우저. 그동안 moneycode-seven.vercel.app 사용'],
    ['miraeium.com이 안 열림', '정상. 루트 도메인은 향후 홈페이지용으로 비워 둠', '조치 불필요'],
    ['메일이 안 보임', '프로모션·스팸함 분류, 또는 하루 100통 초과', '스팸함 확인·“스팸 아님” 표시, Resend Logs에서 발송 상태 확인']], [2.2, 2.2, 2.8]),
];

// ───────────────────────── 제7장 요금·보안
const ch7 = [
  H1('제7장 요금제 주의점과 보안·개인정보 체크리스트'),
  H2('7.1 무료 요금제의 조건'),
  ...BOX('Vercel Hobby는 “개인·비상업 용도”로 제한됩니다', ['Vercel 약관은 Hobby(무료) 요금제를 개인적·비상업적 사용으로 한정합니다. 머니ID는 상담 신청을 받는 등 사업과 연결될 수 있어, 정식 운영이 본격화되면 **Pro 요금제 전환을 검토**하는 것이 안전합니다. 경계가 애매하면 Vercel에 직접 문의하세요.'], 'warn'),
  ...BOX('Supabase 무료 프로젝트는 일주일 비활성 시 일시정지됩니다', ['신청이 거의 없는 기간이 일주일 이상 이어지면 프로젝트가 일시정지되어 사이트가 오류를 낼 수 있습니다. 정지되면 Supabase 대시보드에서 다시 켤 수 있고(Restore), Pro 요금제는 정지되지 않습니다. 구글 시트 15분 동기화가 DB를 주기적으로 읽긴 하지만, 정지를 막아 준다고 보장할 수는 없습니다.'], 'warn'),
  ...T(['서비스', '무료 한도', '넘으면'], [
    ['Supabase', 'DB 500MB, 활성 프로젝트 2개', 'Pro 요금제'], ['Resend', '하루 100통, 월 3,000통', '발송 실패 → 유료 플랜'],
    ['Cloudflare Turnstile', '무료', '-'], ['Google Apps Script', '개인 계정 일일 한도(15분 주기는 충분)', '동기화 지연'],
    ['Vercel Hobby', '개인·비상업 + 사용량 한도', 'Pro 요금제']], [1.4, 2.6, 2]),
  H2('7.2 보안·개인정보 체크리스트'),
  ...T(['점검', '상태', '설명'], [
    ['비밀값이 코드·GitHub에 없음', '자동 점검', '매 단계 종료 시 키 패턴 검사 실행'],
    ['비밀값에 NEXT_PUBLIC_ 없음', '자동 점검', '비밀값이 브라우저로 새지 않게'],
    ['Vercel 비밀 변수 Sensitive 켜기', '권장', 'MONEYCODE_SUPABASE_SERVICE_ROLE_KEY, APP_HMAC_SECRET, TURNSTILE_SECRET_KEY 등'],
    ['Supabase 모든 표 RLS 켜짐', '완료', '외부에서 표 직접 접근 차단'],
    ['동의 분리·기본값 미체크', '완료', '필수(수집·이용, 14세) / 선택(마케팅·상담·문자) 별도 체크, 동의 시각 저장'],
    ['수신거부(/unsubscribe)', '완료', '메일 하단 링크로 자동 처리, 모든 목적 철회 시 번호·신청자 삭제'],
    ['구글 시트 공유 제한·2단계 인증', '운영자 확인', '시트에 개인정보 포함'],
    ['개인정보처리방침 위탁처', '완료', 'Supabase·Resend·Vercel·Cloudflare·Google 명시'],
    ['안 쓰는 자원 정리', '할 일', '사용하지 않는 Supabase 프로젝트, Vercel–Supabase 자동 연동, AI Gateway 키 삭제'],
    ['상담 동의 문구 준법 검토', '할 일', '보험 등 금융상품 안내 포함 문구를 전문가에게 검토']], [2.2, 1, 3]),
];

// ───────────────────────── 부록
const appx = [
  H1('부록 A. 참고 자료'),
  ...T(['자료', '위치'], [
    ['설정 안내 페이지(저장소)', 'docs/setup/db-install.html · vercel-env.html · production.html · sheets-sync.html'],
    ['결정 기록', 'docs/decisions.md (D-01 ~ D-26)'], ['기획서', 'docs/PRD.md'],
    ['구글 시트 스크립트 원본', 'integrations/google-sheets/sync-leads.gs'], ['DB 설치 SQL 원본', 'supabase/migrations/0001_init.sql'],
    ['Supabase 요금', 'https://supabase.com/pricing'], ['Supabase 일시정지 안내', 'https://supabase.com/docs/guides/platform/free-project-pausing'],
    ['Resend 발송 한도', 'https://resend.com/docs/knowledge-base/resend-sending-limits'], ['Vercel Hobby 요금제', 'https://vercel.com/docs/plans/hobby'],
    ['Cloudflare Turnstile', 'https://developers.cloudflare.com/turnstile/']], [1.6, 4]),
  H2('부록 B. 이 매뉴얼의 그림 다시 만들기'),
  P('그림은 docs/manual/src/shots.cjs로 생성하고, 이 문서는 docs/manual/src/build.cjs로 만듭니다. 사이트 화면이 바뀌면 shots.cjs의 해당 화면만 고친 뒤 두 스크립트를 다시 실행하면 됩니다.'),
];

const doc = new Document({
  features: { updateFields: true },
  creator: '미래이음랩', title: '머니ID 구축·운영 매뉴얼',
  styles: {
    default: { document: { run: { font: FONT, size: 21, color: '000000' }, paragraph: { spacing: { line: 300, lineRule: LineRuleType.AUTO } } } },
    paragraphStyles: [
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 30, bold: true, color: NAVY }, paragraph: { spacing: { before: 120, after: 220 }, keepNext: true, outlineLevel: 0 } },
      { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 24, bold: true, color: NAVY }, paragraph: { spacing: { before: 300, after: 120 }, keepNext: true, outlineLevel: 1 } },
      { id: 'Heading3', name: 'Heading 3', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 21, bold: true, color: BLUE }, paragraph: { spacing: { before: 200, after: 80 }, keepNext: true, outlineLevel: 2 } },
    ],
  },
  numbering: { config: numberingConfigs },
  sections: [{
    properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1440, bottom: 1440, left: 1440, right: 1440 } } },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [r('머니ID 구축·운영 매뉴얼 | ', { size: 17, color: GRAY }), new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 17, color: GRAY })] })] }) },
    children: [...cover, ...toc, ...summary, ...ch1, ...ch2, ...ch3, ...ch4, ...ch5, ...ch6, ...ch7, ...appx],
  }],
});
Packer.toBuffer(doc).then((b) => { fs.writeFileSync(path.resolve(__dirname, '../머니ID_구축운영_매뉴얼.docx'), b); console.log('written', b.length); });
