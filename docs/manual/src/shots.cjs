// 매뉴얼용 화면 그림 생성기: 각 사이트 화면을 단순화해 그리고, 클릭·입력 위치를 빨간 상자와 번호로 표시한다.
// 실제 화면은 사이트 업데이트로 달라질 수 있다. 비밀값은 모두 가림(••••) 처리.
const { chromium } = require('playwright');
const path = require('path');
const FONT = path.resolve(__dirname, '../../../node_modules/pretendard/dist/public/static');
const OUT = path.resolve(__dirname, '../img');

const css = `
@font-face{font-family:P;src:url(file://${FONT}/Pretendard-Regular.otf);font-weight:400}
@font-face{font-family:P;src:url(file://${FONT}/Pretendard-SemiBold.otf);font-weight:600}
@font-face{font-family:P;src:url(file://${FONT}/Pretendard-Bold.otf);font-weight:700}
*{box-sizing:border-box}body{margin:0;padding:18px;background:#E9EDF3;font:15px/1.45 P,sans-serif;color:#111827}
.win{width:960px;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 6px 24px rgba(15,23,42,.18)}
.bar{display:flex;align-items:center;gap:8px;background:#F1F3F6;padding:9px 14px;border-bottom:1px solid #DDE2EA}
.dot{width:11px;height:11px;border-radius:50%;background:#D5DAE1}.url{flex:1;margin-left:10px;background:#fff;border:1px solid #DDE2EA;border-radius:8px;padding:4px 12px;font-size:13px;color:#4B5563}
.app{display:flex;min-height:430px}.side{width:200px;background:var(--side,#F8FAFC);border-right:1px solid #E5E7EB;padding:14px 10px}
.side .logo{font-weight:700;font-size:16px;margin:2px 8px 14px;color:var(--brand,#111)}.side .it{padding:7px 10px;border-radius:8px;font-size:14px;color:#374151;margin:2px 0}
.side .it.on{background:#E5E7EB;font-weight:600;color:#111}.main{flex:1;padding:20px 26px;position:relative}
h2{font-size:20px;margin:0 0 4px}.sub{color:#6B7280;font-size:13px;margin:0 0 16px}
.f{margin:0 0 14px}.f label{display:block;font-size:13px;font-weight:600;margin-bottom:5px;color:#374151}
.in{border:1px solid #CBD2DC;border-radius:8px;padding:8px 12px;font-size:14px;background:#fff;min-height:38px}.in.mono,.mono{font-family:ui-monospace,Menlo,monospace;font-size:13px}
.btn{display:inline-block;background:var(--btn,#111827);color:#fff;border-radius:8px;padding:8px 16px;font-weight:600;font-size:14px}
.btn.ghost{background:#fff;color:#111;border:1px solid #CBD2DC}.row{display:flex;gap:12px;align-items:center}
.chip{display:inline-block;border:1px solid #CBD2DC;border-radius:999px;padding:3px 10px;font-size:12px;margin-right:6px}.chip.on{background:#111827;color:#fff;border-color:#111827}
table.t{width:100%;border-collapse:collapse;font-size:13px}table.t th{background:#F3F4F6;text-align:left;padding:7px 9px;border-bottom:1px solid #E5E7EB}table.t td{padding:7px 9px;border-bottom:1px solid #EEF0F3}
.hl{position:relative;outline:3px solid #E11D48;outline-offset:3px;border-radius:6px}
.hl::before{content:attr(data-n);position:absolute;top:-17px;left:-17px;width:26px;height:26px;border-radius:50%;background:#E11D48;color:#fff;font:700 14px/26px P;text-align:center;z-index:5}
.note{position:absolute;background:#E11D48;color:#fff;font-size:13px;font-weight:600;border-radius:8px;padding:5px 10px}
.code{background:#0F172A;color:#E2E8F0;border-radius:8px;padding:12px 14px;font:12.5px/1.6 ui-monospace,monospace;white-space:pre}
.ok{color:#15803D;font-weight:700}.muted{color:#6B7280}.card{border:1px solid #E5E7EB;border-radius:10px;padding:14px;margin-bottom:12px}
.menu{position:absolute;background:#fff;border:1px solid #DDE2EA;border-radius:8px;box-shadow:0 8px 20px rgba(0,0,0,.12);padding:6px;font-size:14px;z-index:4}.menu div{padding:6px 12px;border-radius:6px}
`;
const win = (url, body, opts = {}) => `<div class="win"><div class="bar"><span class="dot"></span><span class="dot"></span><span class="dot"></span><span class="url">${url}</span></div>${body}</div>`;
const app = (brand, items, on, main, vars = '') =>
  `<div class="app" style="${vars}"><div class="side"><div class="logo">${brand}</div>${items.map((x) => `<div class="it ${x === on ? 'on hl' : ''}" ${x === on ? 'data-n="1"' : ''}>${x}</div>`).join('')}</div><div class="main">${main}</div></div>`;

const S = {};

// 0. 전체 구조도
S['00-architecture'] = `<div style="width:1000px;background:#fff;border-radius:14px;padding:26px 28px;font-size:15px">
<div style="font-weight:700;font-size:20px;margin-bottom:4px;color:#1B2A4E">머니코드 서비스 구조 한눈에 보기</div><div class="muted" style="margin-bottom:18px">화살표 = 정보가 흘러가는 방향 · 괄호 = 그 서비스가 맡은 일</div>
<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:16px;align-items:stretch">
${[
  ['① 사용자 휴대폰·PC', '진단 15문항 응답<br>이름·이메일·휴대폰 입력', '#F1F5F9'],
  ['② Cloudflare Turnstile', '사람인지 확인(봇 차단)<br><b>Site Key</b> 공개 / <b>Secret Key</b> 비밀', '#FFF7ED'],
  ['③ 가비아 DNS', 'moneycode.miraeium.com 주소를<br>Vercel 서버로 연결', '#F5F3FF'],
  ['④ Vercel (웹 서버)', '머니코드 사이트 실행<br>채점·리포트 조립·API<br>환경변수(비밀키) 보관', '#EEF2FF'],
  ['⑤ Supabase (데이터베이스)', '결과·신청자·동의·발송기록 저장<br>서울 리전 · RLS 잠금', '#ECFDF5'],
  ['⑥ Resend (메일 발송)', '리포트 메일 발송<br>report@moneycode.miraeium.com', '#FEF2F2'],
  ['⑦ GitHub (코드 보관)', '코드 저장소 miraeium/practice<br>main에 올리면 Vercel 자동 배포', '#F8FAFC'],
  ['⑧ Google 시트', '15분마다 신청자 명단 동기화<br>한글 칸 · 운영자 메모', '#F0FDF4'],
  ['⑨ Claude Code', '기획·코드 작성·테스트·배포 보조<br>(이 매뉴얼 작성 포함)', '#FDF4FF'],
].map(([t, d, bg]) => `<div style="background:${bg};border:1.5px solid #CBD5E1;border-radius:12px;padding:12px 14px"><div style="font-weight:700;color:#1B2A4E;margin-bottom:4px">${t}</div><div style="font-size:13.5px;color:#334155">${d}</div></div>`).join('')}
</div>
<div style="margin-top:18px;background:#F8FAFC;border-left:5px solid #2563EB;border-radius:8px;padding:12px 16px;font-size:14px;line-height:1.75">
<b>신청 1건이 처리되는 순서</b><br>
①에서 진단 → ③ 주소로 ④ Vercel 접속 → ④가 채점해 ⑤에 결과 저장 → 신청 시 ②로 사람 확인 → ⑤에 신청자·동의 저장 → ⑥으로 리포트 메일 발송 → ⑧ 구글 시트에 15분 안에 반영<br>
<b>코드가 바뀔 때</b>: ⑨가 코드 수정 → ⑦ GitHub main에 올림 → ④ Vercel이 자동으로 새 버전 배포(약 1~2분)</div></div>`;

// 1. GitHub 앱 설치
S['01-github-app'] = win('github.com/apps/claude/installations/new', `<div class="main" style="padding:26px 34px">
<h2>Install Claude</h2><p class="sub">Install on your personal account <b>miraeium</b></p>
<div class="card"><div class="row" style="margin-bottom:8px"><input type="radio"> <span>All repositories</span></div>
<div class="row hl" data-n="1" style="padding:4px"><input type="radio" checked> <b>Only select repositories</b></div>
<div class="in hl" data-n="2" style="margin:14px 0 0 26px;width:420px">🔒 miraeium/<b>practice</b> &nbsp;<span class="muted">× </span></div></div>
<div class="card"><b>Permissions</b><div class="muted" style="font-size:13px">Read and write access to code, pull requests …</div></div>
<span class="btn hl" data-n="3" style="--btn:#1F883D;background:#1F883D">Install</span></div>`);

// 2. Supabase 새 프로젝트
S['02-supabase-new'] = win('supabase.com/dashboard/new', app('⚡ supabase', ['Projects', 'Organizations', 'Account'], 'Projects', `
<h2>Create a new project</h2><p class="sub">Organization: miraeium</p>
<div class="f"><label>Project name</label><div class="in hl" data-n="2">moneycode</div></div>
<div class="f"><label>Database Password</label><div class="row"><div class="in mono hl" data-n="3" style="flex:1">••••••••••••••••••••</div><span class="btn ghost">Generate a password</span></div><div class="muted" style="font-size:12px;margin-top:4px">비밀번호는 안전한 곳에 따로 보관(앱에서는 쓰지 않음)</div></div>
<div class="f"><label>Region</label><div class="in hl" data-n="4">Northeast Asia (Seoul) · ap-northeast-2</div></div>
<span class="btn hl" data-n="5" style="background:#3ECF8E;color:#062">Create new project</span>`, '--brand:#3ECF8E'));

// 3. Supabase SQL Editor
S['03-supabase-sql'] = win('supabase.com/dashboard/project/dnsmjosznkoxoqobiise/sql/new', app('moneycode', ['Table Editor', 'SQL Editor', 'Database', 'Authentication', 'Storage', 'Project Settings'], 'SQL Editor', `
<div class="row" style="justify-content:space-between;margin-bottom:10px"><span class="btn ghost hl" data-n="2">+ New query</span><span class="btn hl" data-n="4" style="background:#3ECF8E;color:#052">Run ▶</span></div>
<div class="code hl" data-n="3" style="height:150px">-- 머니코드 설치 SQL (안내 페이지에서 복사해 붙여넣기)
create table public.leads ( ... );
create table public.responses ( ... );
...
notify pgrst, 'reload schema';   ← 맨 아래 줄이 이것인지 확인</div>
<div style="margin-top:12px" class="hl" data-n="5"><table class="t"><tr><th>종류</th><th>이름</th><th>상태</th></tr>
<tr><td>표</td><td>email_logs</td><td class="ok">RLS 켜짐</td></tr><tr><td>표</td><td>leads</td><td class="ok">RLS 켜짐</td></tr><tr><td>표</td><td>rate_limit_events</td><td class="ok">RLS 켜짐</td></tr><tr><td>표</td><td>responses</td><td class="ok">RLS 켜짐</td></tr>
<tr><td>함수</td><td>hit_rate_limit · unsubscribe_lead · upsert_lead_and_link</td><td class="ok">있음 (3줄)</td></tr></table></div>`, '--brand:#3ECF8E'));

// 4. Supabase API 키
S['04-supabase-keys'] = win('supabase.com/dashboard/project/dnsmjosznkoxoqobiise/settings/api-keys', app('moneycode', ['General', 'Compute and Disk', 'Data API', 'API Keys', 'JWT Keys', 'Billing'], 'API Keys', `
<h2>API Keys</h2><p class="sub">Project Settings → API Keys</p>
<div class="f"><label>Project URL <span class="muted">(Data API 메뉴에도 있음)</span></label><div class="in mono hl" data-n="2">https://dnsmjosznkoxoqobiise.supabase.co</div></div>
<div class="card"><b>Publishable key</b> <span class="muted" style="font-size:12px">— 브라우저용. 머니코드에서는 쓰지 않음</span><div class="in mono" style="margin-top:6px">sb_publishable_••••••••</div></div>
<div class="card"><b>Secret keys</b> <span class="muted" style="font-size:12px">— 서버 전용(모든 권한). 절대 공유 금지</span>
<div class="row" style="margin-top:6px"><div class="in mono" style="flex:1">sb_secret_••••••••••••••••</div><span class="btn ghost hl" data-n="3">Reveal · Copy</span></div></div>
<div class="note" style="right:26px;bottom:18px">③ → Vercel의 MONEYCODE_SUPABASE_SERVICE_ROLE_KEY</div>`, '--brand:#3ECF8E'));

// 5. Supabase Table Editor
S['05-supabase-table'] = win('supabase.com/dashboard/project/dnsmjosznkoxoqobiise/editor', app('moneycode', ['Table Editor', 'SQL Editor', 'Database', 'Project Settings'], 'Table Editor', `
<div class="row" style="margin-bottom:12px"><span class="muted">schema</span><span class="chip on hl" data-n="2">public</span><span class="chip">email_logs</span><span class="chip hl" data-n="3" style="background:#DCFCE7;border-color:#16A34A;font-weight:700">leads</span><span class="chip">rate_limit_events</span><span class="chip">responses</span></div>
<table class="t"><tr><th>name</th><th>email</th><th>phone</th><th>type_code</th><th>consent_consult</th><th>consent_marketing</th><th>created_at</th></tr>
<tr><td>홍길동</td><td>a••@gmail.com</td><td>010••••5678</td><td>CDLB-G</td><td>true</td><td>false</td><td>2026-12-05 01:00</td></tr>
<tr><td>김머니</td><td>m••@naver.com</td><td>NULL</td><td>RVHO-W</td><td>false</td><td>true</td><td>2026-12-04 15:30</td></tr></table>
<div class="muted" style="margin-top:12px;font-size:13px">휴대폰 화면에서는 오른쪽 위 ☰ 메뉴 → Table Editor → 표 목록에서 leads 선택</div>`, '--brand:#3ECF8E'));

// 6. Cloudflare Turnstile 위젯 만들기
S['06-turnstile-add'] = win('dash.cloudflare.com/…/turnstile/add', app('☁ Cloudflare', ['Account Home', 'Domains', 'Turnstile', 'Zero Trust', 'Manage Account'], 'Turnstile', `
<h2>Add widget</h2><p class="sub">사이트에 넣을 '사람 확인' 상자를 만듭니다</p>
<div class="f"><label>Widget name</label><div class="in hl" data-n="2">moneycode</div></div>
<div class="f"><label>Hostname management</label><div class="in hl" data-n="3"><span class="chip">moneycode.miraeium.com ×</span><span class="chip">moneycode-seven.vercel.app ×</span> <span class="muted">+ Add Hostnames</span></div></div>
<div class="f"><label>Widget Mode</label><span class="chip on hl" data-n="4">Managed</span><span class="chip">Non-interactive</span><span class="chip">Invisible</span></div>
<div class="f"><label>Pre-clearance</label><span class="chip on">No</span><span class="chip">Yes</span></div>
<span class="btn hl" data-n="5" style="background:#F38020">Create</span>`, '--brand:#F38020'));

// 7. Turnstile 키
S['07-turnstile-keys'] = win('dash.cloudflare.com/…/turnstile/widget/moneycode', app('☁ Cloudflare', ['Account Home', 'Turnstile'], 'Turnstile', `
<h2>moneycode</h2><p class="sub">위젯이 만들어졌습니다 · Settings에서 Hostname 추가·수정</p>
<div class="f"><label>Site Key <span class="muted">— 공개값(브라우저에 보여도 됨)</span></label><div class="row"><div class="in mono hl" data-n="1" style="flex:1">0x4AAAAAAA••••••••</div><span class="btn ghost">Copy</span></div></div>
<div class="note" style="position:static;display:inline-block;margin:-6px 0 12px">① → Vercel의 NEXT_PUBLIC_TURNSTILE_SITE_KEY</div>
<div class="f"><label>Secret Key <span class="muted">— 비밀값(서버 전용)</span></label><div class="row"><div class="in mono hl" data-n="2" style="flex:1">0x4AAAAAAA••••••••••••••••</div><span class="btn ghost">Copy</span><span class="btn ghost">Rotate</span></div></div>
<div class="note" style="position:static;display:inline-block;margin-top:-6px">② → Vercel의 TURNSTILE_SECRET_KEY · 노출되면 Rotate로 새로 발급</div>`, '--brand:#F38020'));

// 8. Resend 도메인
S['08-resend-domain'] = win('resend.com/domains/moneycode.miraeium.com', app('Resend', ['Emails', 'Broadcasts', 'Domains', 'API Keys', 'Logs', 'Settings'], 'Domains', `
<div class="row" style="justify-content:space-between"><h2>moneycode.miraeium.com</h2><span class="chip hl" data-n="4" style="background:#DCFCE7;border-color:#16A34A;color:#166534;font-weight:700">Verified</span></div><p class="sub">Region: Tokyo (ap-northeast-1)</p>
<div class="hl" data-n="2"><table class="t"><tr><th>Type</th><th>Name</th><th>Content(값)</th><th>Priority</th><th>Status</th></tr>
<tr><td>MX</td><td>send.moneycode</td><td class="mono">feedback-smtp.ap-northeast-1.amazonses.com</td><td>10</td><td class="ok">Verified</td></tr>
<tr><td>TXT</td><td>send.moneycode</td><td class="mono">v=spf1 include:amazonses.com ~all</td><td>-</td><td class="ok">Verified</td></tr>
<tr><td>TXT</td><td>resend._domainkey.moneycode</td><td class="mono">p=MIGfMA0GCSqGSIb3DQEB••••(긴 값)</td><td>-</td><td class="ok">Verified</td></tr></table></div>
<div class="row" style="margin-top:14px"><span class="btn ghost hl" data-n="3">Verify DNS Records</span><span class="muted" style="font-size:13px">가비아에 ②를 넣고 누르기 (반영까지 수 분~수 시간)</span></div>`, '--brand:#111'));

// 9. Resend API 키
S['09-resend-apikey'] = win('resend.com/api-keys', app('Resend', ['Emails', 'Domains', 'API Keys', 'Logs'], 'API Keys', `
<h2>Create API Key</h2><p class="sub">메일 보내기 전용 열쇠</p>
<div class="f"><label>Name</label><div class="in hl" data-n="2">moneycode-production</div></div>
<div class="f"><label>Permission</label><span class="chip">Full access</span><span class="chip on hl" data-n="3">Sending access</span></div>
<div class="f"><label>Domain</label><div class="in hl" data-n="4">moneycode.miraeium.com</div></div>
<span class="btn hl" data-n="5">Add</span>
<div class="card" style="margin-top:16px"><b>re_••••••••••••••••</b> <span class="muted" style="font-size:12px">— 이 화면에서 한 번만 보임 → 바로 Vercel RESEND_API_KEY에 붙여넣기</span></div>`, '--brand:#111'));

// 10. 가비아 DNS
S['10-gabia-dns'] = win('dns.gabia.com — miraeium.com DNS 설정', `<div class="main" style="padding:22px 28px">
<h2>miraeium.com · DNS 레코드 설정</h2><p class="sub">My가비아 → DNS 관리툴 → miraeium.com <b>설정</b> → <b class="hl" data-n="1">레코드 추가</b></p>
<table class="t hl" data-n="2"><tr><th>타입</th><th>호스트</th><th>값/위치</th><th>TTL</th><th>우선순위</th><th>용도</th></tr>
<tr style="background:#EEF2FF"><td>CNAME</td><td><b>moneycode</b></td><td class="mono">cname.vercel-dns.com.</td><td>600</td><td>-</td><td>사이트 주소 → Vercel</td></tr>
<tr><td>MX</td><td><b>send.moneycode</b></td><td class="mono">feedback-smtp.ap-northeast-1.amazonses.com</td><td>600</td><td>10</td><td>Resend 반송 처리</td></tr>
<tr><td>TXT</td><td><b>send.moneycode</b></td><td class="mono">v=spf1 include:amazonses.com ~all</td><td>600</td><td>-</td><td>SPF(발송 허가)</td></tr>
<tr><td>TXT</td><td><b>resend._domainkey.moneycode</b></td><td class="mono">p=MIGfMA0…(Resend 화면 값 그대로)</td><td>600</td><td>-</td><td>DKIM(서명)</td></tr>
<tr><td>TXT</td><td><b>_dmarc.moneycode</b></td><td class="mono">v=DMARC1; p=none; rua=mailto:miraeium@gmail.com</td><td>600</td><td>-</td><td>DMARC(정책)</td></tr></table>
<div class="row" style="margin-top:14px"><span class="btn hl" data-n="3" style="background:#1E5EFF">저장</span><span class="muted" style="font-size:13px">호스트에는 <b>.miraeium.com 앞부분만</b> 입력 · 기존 레코드는 지우지 않고 '추가'만</span></div></div>`);

// 11. Vercel 프로젝트 가져오기
S['11-vercel-import'] = win('vercel.com/new', `<div class="main" style="padding:24px 30px">
<h2>Let's build something new</h2><p class="sub">Import Git Repository</p>
<div class="card"><div class="row" style="justify-content:space-between"><span>🐙 <b>miraeium</b> ▾</span><span class="muted">Search…</span></div>
<div class="row" style="justify-content:space-between;margin-top:10px;padding:8px;border-radius:8px;background:#F8FAFC"><span>📁 <b>practice</b> <span class="muted">· 방금 전</span></span><span class="btn hl" data-n="1">Import</span></div></div>
<div class="card"><div class="f"><label>Project Name</label><div class="in hl" data-n="2">moneycode</div></div>
<div class="f"><label>Framework Preset</label><div class="in">▲ Next.js <span class="muted">(자동 인식)</span></div></div>
<div class="f"><label>Environment Variables</label><div class="in muted">나중에 Settings에서 넣어도 됨</div></div>
<span class="btn hl" data-n="3">Deploy</span></div></div>`);

// 12. Vercel 환경변수
S['12-vercel-env'] = win('vercel.com/miraeium/moneycode/settings/environment-variables', app('▲ moneycode', ['General', 'Domains', 'Environment Variables', 'Git', 'Deployment Protection', 'Functions'], 'Environment Variables', `
<h2>Environment Variables</h2><p class="sub">Settings → Environment Variables</p>
<div class="row" style="align-items:flex-start"><div class="f" style="flex:1"><label>Key</label><div class="in mono hl" data-n="2">TURNSTILE_SECRET_KEY</div></div><div class="f" style="flex:1.3"><label>Value</label><div class="in mono hl" data-n="3">••••••••••••••••</div></div></div>
<div class="f"><label>Environments</label><span class="chip on hl" data-n="4">Production</span><span class="chip on">Preview</span><span class="chip">Development</span></div>
<div class="f"><label>Sensitive</label><span class="chip on hl" data-n="5">● Enabled</span> <span class="muted" style="font-size:12px">저장 후 값이 다시 보이지 않음(비밀값 보호)</span></div>
<span class="btn hl" data-n="6">Save</span>
<div class="card" style="margin-top:14px;font-size:13px"><b>⚠ 경고가 뜨는 경우</b>: Key가 NEXT_PUBLIC_으로 시작하면 "브라우저에 노출됩니다" 경고 → Site Key·사이트 주소처럼 <b>공개값만</b> NEXT_PUBLIC_을 씀</div>`));

// 13. Vercel Redeploy
S['13-vercel-redeploy'] = win('vercel.com/miraeium/moneycode/deployments', app('▲ moneycode', ['Overview', 'Deployments', 'Analytics', 'Logs', 'Settings'], 'Deployments', `
<h2>Deployments</h2><p class="sub">환경변수를 바꾼 뒤에는 반드시 다시 배포해야 반영됩니다</p>
<div class="card" style="position:relative"><div class="row" style="justify-content:space-between"><span><b>phase-6: 시트 동기화 …</b> <span class="chip" style="background:#DCFCE7;border-color:#16A34A">Ready</span> <span class="chip">Production · Current</span></span><span class="btn ghost hl" data-n="2">⋯</span></div>
<div class="menu" style="right:12px;top:52px"><div>Inspect Deployment</div><div>Promote</div><div class="hl" data-n="3" style="font-weight:700">Redeploy</div><div>Instant Rollback</div></div></div>
<div class="card muted" style="margin-top:110px">이전 배포 …</div>`));

// 14. Vercel 도메인
S['14-vercel-domain'] = win('vercel.com/miraeium/moneycode/settings/domains', app('▲ moneycode', ['General', 'Domains', 'Environment Variables', 'Git'], 'Domains', `
<h2>Domains</h2><p class="sub">Settings → Domains</p>
<div class="row"><div class="in hl" data-n="2" style="flex:1">moneycode.miraeium.com</div><span class="btn hl" data-n="3">Add Domain</span></div>
<div class="card" style="margin-top:16px"><b>moneycode.miraeium.com</b> <span class="chip" style="background:#FEF3C7;border-color:#D97706">Invalid Configuration → 가비아 등록 후 Valid</span>
<table class="t hl" data-n="4" style="margin-top:8px"><tr><th>Type</th><th>Name</th><th>Value</th></tr><tr><td>CNAME</td><td>moneycode</td><td class="mono">cname.vercel-dns.com.</td></tr></table>
<div class="muted" style="font-size:13px;margin-top:6px">④ 값을 그대로 가비아에 넣기 · www 리디렉트는 추가하지 않음</div></div>
<div class="card"><b>moneycode-seven.vercel.app</b> <span class="chip" style="background:#DCFCE7;border-color:#16A34A">Valid</span> <span class="muted">— Vercel 기본 주소(계속 사용 가능)</span></div>`));

// 15. 상태 점검
S['15-health'] = win('https://moneycode.miraeium.com/api/health', `<div class="main" style="padding:26px 34px">
<div class="code hl" data-n="1" style="font-size:15px">{
  "env": "ok",           ← 필요한 환경변수가 모두 있음
  "preview": false,      ← 정식 모드(이메일 발송)
  "db": "ok",            ← Supabase 표 연결 정상
  "functions": "ok",     ← DB 함수 3개 정상
  "sheetsExport": true   ← 구글 시트 동기화 토큰 설정됨
}</div>
<table class="t" style="margin-top:16px"><tr><th>이렇게 나오면</th><th>뜻</th><th>할 일</th></tr>
<tr><td class="mono">"env":"missing", "missingEnv":["MAIL_FROM"]</td><td>변수 빠짐(이름만 표시)</td><td>Vercel에 그 이름 추가 → Redeploy</td></tr>
<tr><td class="mono">"db":"tables_missing"</td><td>표 설치 안 됨</td><td>Supabase SQL 설치 다시</td></tr>
<tr><td class="mono">"functions":"function_missing"</td><td>함수 일부 누락</td><td>초기화+재설치 SQL 실행</td></tr>
<tr><td class="mono">"db":"key_invalid"</td><td>Supabase 키 틀림</td><td>Secret key 다시 복사</td></tr></table></div>`);

// 16. 구글 시트 Apps Script 열기
S['16-sheets-appsscript'] = win('docs.google.com/spreadsheets/d/…/edit', `<div style="padding:10px 18px;border-bottom:1px solid #E5E7EB;position:relative">
<div style="font-size:17px">🟩 머니코드 신청자 (비공개)</div>
<div class="row" style="gap:16px;font-size:14px;margin-top:4px"><span>파일</span><span>수정</span><span>보기</span><span>삽입</span><span>서식</span><span>데이터</span><span>도구</span><span class="hl" data-n="1" style="padding:0 4px">확장 프로그램</span><span>도움말</span><span class="hl" data-n="4" style="padding:0 4px;font-weight:700;color:#1B2A4E">머니코드</span></div>
<div class="menu" style="left:420px;top:62px"><div>부가기능</div><div>매크로</div><div class="hl" data-n="2" style="font-weight:700">Apps Script</div></div>
<div class="menu" style="left:690px;top:62px;width:240px"><div class="hl" data-n="6">지금 동기화</div><div>자동 동기화 켜기 (15분마다)</div><div>자동 동기화 끄기</div><div class="hl" data-n="5">토큰 설정</div><div class="muted">주소 설정</div></div></div>
<div style="padding:10px 18px;height:250px;background:linear-gradient(#fff 0 0) padding-box"><div class="code hl" data-n="3" style="width:380px;margin-top:20px;font-size:12px">// Apps Script 편집기 (새 탭)
// Code.gs 내용을 모두 지우고
// 안내 페이지의 코드를 붙여넣기 → 💾 저장
const CONFIG = { … };
function syncLeads() { … }</div></div>`);

// 17. 권한 승인
S['17-sheets-auth'] = win('accounts.google.com/signin/oauth/…', `<div class="main" style="padding:30px 60px">
<div style="font-size:22px;margin-bottom:8px">⚠ Google에서 확인하지 않은 앱</div>
<p class="sub" style="font-size:14px">이 앱은 Google의 확인을 받지 않았습니다. 개발자를 알고 신뢰하는 경우에만 계속하세요.</p>
<div class="row" style="justify-content:space-between;margin:18px 0"><span class="hl" data-n="1" style="color:#1A73E8;padding:2px 4px">고급</span><span class="btn" style="background:#1A73E8">안전한 페이지로 돌아가기</span></div>
<div class="card" style="font-size:14px">직접 만든 스크립트라 나오는 안내입니다.<br><span class="hl" data-n="2" style="color:#1A73E8;text-decoration:underline;padding:2px 4px">머니코드 동기화(으)로 이동(안전하지 않음)</span></div>
<div class="card" style="font-size:14px"><b>머니코드 동기화에서 다음을 요청합니다</b><br>· 이 스프레드시트 보기·수정 · 외부 서비스에 연결 · 사용자가 없을 때 실행<div style="text-align:right;margin-top:8px"><span class="btn hl" data-n="3" style="background:#1A73E8">허용</span></div></div></div>`);

// 18. 결과 시트
S['18-sheets-result'] = win('docs.google.com/spreadsheets/d/…/edit#gid=신청자', `<div style="padding:12px 16px;overflow:hidden">
<table class="t" style="font-size:12px"><tr style="background:#1B2A4E;color:#fff">${['신청일시', '이름', '휴대폰 번호', '이메일', '진단 유형', '1:1 재무상담 연락 동의', '서비스 알림 문자 동의', '광고 문자 수신 동의', '이메일 광고 수신 동의', '관리번호(ID)', '연락상태', '메모'].map((h, i) => `<th style="background:${i >= 10 ? '#2563EB' : '#1B2A4E'};color:#fff;font-size:11.5px">${h}</th>`).join('')}</tr>
<tr><td>2026-12-05 10:00</td><td>홍길동</td><td>010-1234-5678</td><td>a••@gmail.com</td><td>CDLB-G</td><td class="hl" data-n="1"><b>동의</b></td><td>미동의</td><td>미동의</td><td>동의</td><td class="mono">3f2a…</td><td class="hl" data-n="2" style="background:#FFFBEB">통화완료</td><td style="background:#FFFBEB">12/6 오후</td></tr>
<tr><td>2026-12-05 00:30</td><td>김머니</td><td></td><td>m••@naver.com</td><td>RVHO-W</td><td>미동의</td><td>미동의</td><td>미동의</td><td>수신거부</td><td class="mono">9b71…</td><td style="background:#FFFBEB"></td><td style="background:#FFFBEB"></td></tr></table>
<div class="row" style="margin-top:22px;gap:6px;font-size:13px"><span class="chip on">신청자</span><span class="chip hl" data-n="3">항목 안내</span><span class="chip hl" data-n="4">동기화 기록</span></div></div>`);

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1060, height: 600 }, deviceScaleFactor: 2 });
  for (const [name, body] of Object.entries(S)) {
    await p.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body><div id="shot" style="display:inline-block;padding:14px">${body}</div></body></html>`);
    await p.evaluate(() => document.fonts.ready);
    await p.locator('#shot').screenshot({ path: `${OUT}/${name}.png` });
    console.log('ok', name);
  }
  await b.close();
})();
