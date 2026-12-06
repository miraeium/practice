// 머니ID 32유형 진단 체계 보고서 생성기 — 원본: content/ (questions.json, reports/*.md → generated/content.json, finance-profiles.md 등)
// 실행: (루트에서) npx tsx scripts/build-content.ts && node docs/types-report/src/build.cjs
const fs = require('fs');
const path = require('path');
const D = require('docx');
const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, BorderStyle, ShadingType, AlignmentType, HeadingLevel, Footer, PageNumber, TableOfContents, LevelFormat, VerticalAlign, LineRuleType } = D;

const ROOT = path.resolve(__dirname, '../../..');
const C = JSON.parse(fs.readFileSync(path.join(ROOT, 'lib/content/generated/content.json'), 'utf8'));
const copy = fs.readFileSync(path.join(ROOT, 'lib/copy.ts'), 'utf8');
const pick = (name) => { const m = copy.match(new RegExp(`${name}\\s*=\\s*\\n?\\s*'([^']+)'`)); if (!m) throw new Error(name); return m[1]; };
const DISCLAIMER = pick('DISCLAIMER_FULL'), TRADEMARK = pick('TRADEMARK_NOTE'), PF_TOP = pick('PORTFOLIO_TOP'), PF_BOTTOM = pick('PORTFOLIO_BOTTOM');

const FONT = '맑은 고딕', NAVY = '1B2A4E', BLUE = '2563EB', GRAY = '5B6475', LINE = 'C9D2E3', TEAL = '0F766E';
const W = 9026;
const r = (text, o = {}) => new TextRun({ text, font: FONT, size: o.size ?? 21, bold: o.bold, color: o.color, italics: o.italics });
// 인라인: **굵게**, *기울임*, {{evidence.x}}
function runs(s, o = {}) {
  const out = [];
  for (const t of s.split(/(\*\*[^*]+\*\*|\{\{evidence\.\w+\}\}|\*[^*\s][^*]*\*)/).filter(Boolean)) {
    if (t.startsWith('**')) out.push(r(t.slice(2, -2), { ...o, bold: true }));
    else if (t.startsWith('{{')) out.push(r('〔응답 근거 문장〕 ', { ...o, color: TEAL, bold: true }));
    else if (t.startsWith('*') && t.endsWith('*') && t.length > 2) out.push(r(t.slice(1, -1), { ...o, italics: true }));
    else out.push(r(t, o));
  }
  return out;
}
const P = (s, o = {}) => new Paragraph({ children: Array.isArray(s) ? s : runs(s, o), spacing: { after: o.after ?? 100, line: 300, lineRule: LineRuleType.AUTO }, alignment: o.align, indent: o.indent });
const H1 = (s) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [r(s, { size: 30, bold: true, color: NAVY })], pageBreakBefore: true, border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: BLUE, space: 4 } } });
const H2 = (s, o = {}) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [r(s, { size: 24, bold: true, color: NAVY })], pageBreakBefore: o.newPage });
const H3 = (s) => new Paragraph({ heading: HeadingLevel.HEADING_3, children: [r(s, { size: 21, bold: true, color: BLUE })] });
const numberingConfigs = [{ reference: 'bul', levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 420, hanging: 280 } } } }] }];
const B = (s, prefix = []) => new Paragraph({ numbering: { reference: 'bul', level: 0 }, children: [...prefix, ...(Array.isArray(s) ? s : runs(s))], spacing: { after: 60, line: 300, lineRule: LineRuleType.AUTO } });
const border = { style: BorderStyle.SINGLE, size: 4, color: LINE };
const borders = { top: border, bottom: border, left: border, right: border };
const cell = (s, w, o = {}) => new TableCell({ width: { size: w, type: WidthType.DXA }, borders, verticalAlign: VerticalAlign.CENTER, columnSpan: o.span,
  shading: o.fill ? { type: ShadingType.CLEAR, color: 'auto', fill: o.fill } : undefined, margins: { top: 60, bottom: 60, left: 100, right: 100 },
  children: String(s).split('\n').map((line) => new Paragraph({ alignment: o.align, children: runs(line, { size: o.size ?? (o.head ? 19 : 19), bold: o.bold, color: o.head ? 'FFFFFF' : o.color }), spacing: { after: 0, line: 260, lineRule: LineRuleType.AUTO } })) });
const widths = (ratios) => { const sum = ratios.reduce((a, b) => a + b, 0); const ws = ratios.map((x) => Math.floor((W * x) / sum)); ws[ws.length - 1] += W - ws.reduce((a, b) => a + b, 0); return ws; };
const T = (head, rows, ratios, o = {}) => { const ws = widths(ratios);
  return [new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: ws, rows: [
    new TableRow({ tableHeader: true, children: head.map((h, i) => cell(h, ws[i], { head: true, bold: true, fill: NAVY })) }),
    ...rows.map((row) => new TableRow({ cantSplit: true, children: row.map((c, i) => cell(c, ws[i], { bold: i === 0 && !o.plainFirst, fill: o.firstFill && i === 0 ? 'F1F3F7' : undefined })) }))] }), P('', { after: 60 })]; };
const BOX = (title, lines, kind = 'info') => { const c = { info: [BLUE, 'EEF3FD'], warn: ['C2410C', 'FFF4EC'], tip: ['15803D', 'EEF8F1'], key: [NAVY, 'F1F3F7'] }[kind];
  const none = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
  return [new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: [W], rows: [new TableRow({ cantSplit: true, children: [new TableCell({ width: { size: W, type: WidthType.DXA },
    borders: { top: none, bottom: none, right: none, left: { style: BorderStyle.SINGLE, size: 36, color: c[0] } }, shading: { type: ShadingType.CLEAR, color: 'auto', fill: c[1] }, margins: { top: 110, bottom: 110, left: 200, right: 160 },
    children: [new Paragraph({ children: [r(title, { bold: true, color: c[0] })], spacing: { after: 60 } }), ...lines.map((l) => new Paragraph({ children: runs(l, { size: 20 }), spacing: { after: 40, line: 280, lineRule: LineRuleType.AUTO } }))] })] })] }), P('', { after: 80 })]; };

// ── 데이터
const Q = C.questions;
const axes = [...Q.axes].sort((a, b) => a.order - b.order);
const axisById = Object.fromEntries(axes.map((a) => [a.id, a]));
const poleLabel = (axisId, code) => { const a = axisById[axisId]; return a.poles.first.code === code ? a.poles.first.label : a.poles.second.label; };
const ORDER = ['RDLB', 'RDHB', 'CDLB', 'CDHB', 'RDLO', 'RDHO', 'CDLO', 'CDHO', 'RVLB', 'RVLO', 'CVLB', 'CVLO', 'RVHB', 'RVHO', 'CVHB', 'CVHO'];
const GROUPS = [['D·B 묶음 — 검증된 실적 + 계획 설계', ORDER.slice(0, 4)], ['D·O 묶음 — 검증된 실적 + 기회 포착', ORDER.slice(4, 8)], ['V·L 묶음 — 미래 시나리오 + 효율 계산', ORDER.slice(8, 12)], ['V·H 묶음 — 미래 시나리오 + 삶의 의미', ORDER.slice(12, 16)]];
const REP = C.reports;
for (const k of ORDER) if (!REP[k]) throw new Error('missing report ' + k);
const blockText = (rep, no, variant) => rep.blocks[no - 1].segments.filter((s) => s.variant === null || s.variant === variant).map((s) => s.markdown).join('\n');
const boldItems = (md) => [...md.matchAll(/^\d\. \*\*([^*]+)\*\*/gm)].map((m) => m[1]);
const pairs = (rep) => { const md = blockText(rep, 8, null); const g = md.match(/잘 맞는 유형 · ([A-Z]{4}) ([^*]+)\*\*/); const b = md.match(/서로 보완하는 유형 · ([A-Z]{4}) ([^*]+)\*\*/); return { good: g ? `${g[1]} ${g[2].trim()}` : '', comp: b ? `${b[1]} ${b[2].trim()}` : '' }; };
const sourceOf = (rep) => { const m = blockText(rep, 9, null).match(/^> 출처: (.+)$/m); return m ? m[1].replace(/\*/g, '') : ''; };
const refAT = (ref) => `${ref}-A / ${ref}-T`;

// ── 리포트 블록 마크다운 → 문단
const TAG = { G: ['G형 ', NAVY], W: ['W형 ', TEAL] };
function renderMd(md, variant) {
  const out = []; const lines = md.split('\n'); let i = 0;
  const tag = variant ? [r(` ${TAG[variant][0]}`, { bold: true, color: 'FFFFFF', size: 17 }), r(' ', { size: 17 })] : [];
  const tagRun = variant ? [new TextRun({ text: ` ${variant === 'G' ? 'G형 단단한' : 'W형 섬세한'} `, font: FONT, size: 17, bold: true, color: 'FFFFFF', shading: { type: ShadingType.CLEAR, color: 'auto', fill: TAG[variant][1] } }), r('  ', { size: 17 })] : [];
  void tag;
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    if (l.startsWith('|')) { const rows = []; while (i < lines.length && lines[i].startsWith('|')) { rows.push(lines[i]); i++; }
      const cells = rows.filter((x) => !/^\|\s*-/.test(x)).map((x) => x.split('|').slice(1, -1).map((c) => c.trim()));
      out.push(...T(cells[0], cells.slice(1), cells[0].map((_, j) => (j === 2 ? 2.4 : 1.2)))); continue; }
    if (l.startsWith('> ')) { out.push(P(l.slice(2), { size: 17, color: GRAY })); i++; continue; }
    if (l.startsWith('- [ ] ')) { out.push(P([...tagRun, r('☐  ', { color: BLUE, bold: true }), ...runs(l.slice(6))], { indent: { left: 300 }, after: 60 })); i++; continue; }
    if (l.startsWith('- ')) { out.push(B(l.slice(2), tagRun)); i++; continue; }
    const m = l.match(/^(\d)\. (.*)$/); if (m) { out.push(P([...tagRun, r(`${m[1]}. `, { bold: true, color: BLUE }), ...runs(m[2])], { indent: { left: 300 }, after: 60 })); i++; continue; }
    out.push(P([...tagRun, ...runs(l)])); i++;
  }
  return out;
}
function renderBlock(rep, no) {
  const blk = rep.blocks[no - 1]; const out = [H3(`${'①②③④⑤⑥⑦⑧⑨'[no - 1]} ${blk.title}`)];
  if (no === 6) out.push(P(PF_TOP, { size: 19, color: GRAY }));
  for (const seg of blk.segments) out.push(...renderMd(seg.markdown, seg.variant));
  if (no === 6) out.push(P(PF_BOTTOM, { size: 19, color: GRAY }));
  return out;
}

// ── 표지
const today = '2026년 12월 5일';
const cover = [P('', { after: 1300 }),
  new Paragraph({ children: [r('진단 체계 보고서 · 콘텐츠 전문', { size: 22, bold: true, color: BLUE })], spacing: { after: 160 } }),
  new Paragraph({ children: [r('머니ID 32유형 진단 보고서', { size: 50, bold: true, color: NAVY })], spacing: { after: 120 }, border: { bottom: { style: BorderStyle.SINGLE, size: 16, color: BLUE, space: 8 } } }),
  new Paragraph({ children: [r('5축·15문항 진단 설계와 16유형 × 위험반응 G/W 리포트 전문', { size: 27, color: NAVY })], spacing: { after: 220 } }),
  P('머니ID가 어떤 근거로 사람의 금융 행동 성향을 5개 축으로 나누고, 15개 문항으로 어떻게 판정하며, 32가지 결과마다 어떤 리포트를 보여 주는지를 한 권으로 정리했습니다. 진단 설계의 근거(행동재무 연구), 문항 전문과 채점 규칙, 리포트 작성 규격, 16개 기본 유형의 리포트 전문(G형·W형 변형 포함)을 담았습니다.', { color: '333333' }),
  P('', { after: 260 }),
  ...T(['항목', '내용'], [['문서 번호', 'MC-RPT-2026-02 · 버전 1.0'], ['작성일', today], ['콘텐츠 버전', `문항 v${Q.version} · 리포트 v1.0.0 (16종)`], ['운영 주체', '미래이음랩 · 대표 현승민 CFP'], ['원본 파일', 'content/questions.json · content/reports/*.md · content/finance-profiles.md · content/scoring.md'], ['서비스', 'https://moneycode.miraeium.com']], [1, 3]),
  ...BOX('이용 시 유의사항', [`• ${DISCLAIMER}`, `• ${TRADEMARK}`, '• 유형 결과는 “지금의 경향”이며 고정된 성격 판정이 아닙니다. 15문항(축당 3문항)의 짧은 진단이라 측정 정밀도에 한계가 있습니다(1.4절).'], 'warn'),
];
const toc = [new Paragraph({ children: [r('목차', { size: 30, bold: true, color: NAVY })], pageBreakBefore: true, spacing: { after: 200 }, border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: BLUE, space: 4 } } }),
  new TableOfContents('목차', { hyperlink: true, headingStyleRange: '1-2' }), P('※ 목차가 비어 보이면 목차 위를 클릭 → [필드 업데이트] → [전체 목차 업데이트].', { size: 18, color: GRAY })];

// ── 이그제큐티브 서머리
const summary = [H1('이그제큐티브 서머리'),
  P('머니ID는 20~30대가 자신의 돈 습관을 비난 없이 이해하고, 30일 안에 해 볼 행동 3가지를 얻도록 설계한 금융 행동 성향 진단입니다. 투자자문·상품 추천이 아닌 금융 교육·엔터테인먼트 도구입니다.'),
  H2('진단 한눈에 보기'),
  ...T(['항목', '내용'], [['문항', '15문항(5축 × 3), A/B 양자택일, 약 100초'], ['판정 축', '정보원천(C/R) · 판단근거(D/V) · 결정기준(L/H) · 운용방식(B/O) · 위험반응(G/W)'], ['결과', '기본 16유형 × 위험반응 2 = 32유형, 표기 예: CDLB-G'],
    ['성향 강도', '축마다 62.5%(살짝) 또는 87.5%(뚜렷함) 두 단계로 표시'], ['리포트', '9블록, 사용자 1명 기준 900~1,300자. 응답 근거 문장 5개가 사용자 답에 따라 자동으로 들어감'], ['제공 방식', '화면 요약(무료) + 이름·이메일 신청 시 리포트 전문(화면·메일)']], [1, 4]),
  H2('진단 · 처방 · 액션 플랜'),
  ...T(['영역', '진단(현재 상태)', '처방(설계상 대응)', '액션 플랜'], [
    ['측정 정밀도', '축당 3문항이라 경계 근처 응답은 결과가 바뀔 수 있음', '강도를 라플라스 평활로 보수 표시(100% 표기 없음), “경향” 표현', '응답 데이터가 쌓이면 축당 문항 확대 검토, 90일 재검사 알림'],
    ['응답 쏠림', '바람직해 보이는 선택지로 쏠릴 위험(6문항 수정 완료)', '양쪽 선택지를 모두 긍정어로 서술, 축당 1문항 역채점', '문항별 A/B 비율이 75%를 넘으면 문구 수정'],
    ['유형 분포', '균등 분포 기준 1유형 ≈ 3.1%', '5축이 서로 겹치지 않게 재정의(③에서 ‘안정감’ 제거)', '특정 유형 10% 초과 또는 0.5% 미만이면 해당 축 재검토'],
    ['콘텐츠 신뢰', '모든 주장에 응답 근거, 편향 조합 16유형 모두 다름', '근거 문장은 실제 고른 문항에서만 인용(항상 사실)', '통계 출처 연 1회 점검, 리포트 간 중복 문장 0건 유지'],
    ['규제·상표', '상품 권유 금지, MBTI 상표 최소 언급', '상품 ‘카테고리’만, 면책 문구 고정 노출', '출시 홍보 전 상표·문구 법률 검토']], [1, 2, 2.2, 2]),
  H2('32유형 전체 목록'),
  ...T(['기본 코드', '유형 이름', '한 줄 소개', 'G형 (침착)', 'W형 (신중)'], ORDER.map((k) => [k, REP[k].nickname, REP[k].catchphrase, `${k}-G 단단한 ${REP[k].nickname}`, `${k}-W 섬세한 ${REP[k].nickname}`]), [0.9, 1.4, 2.3, 1.9, 1.9]),
];

// ── 제1장
const ch1 = [H1('제1장 진단 개요와 설계 원칙'),
  H2('1.1 목적과 비목표'),
  ...T(['구분', '내용'], [['목적', '① 내 돈 습관을 비난 없이 이해 ② 30일 안에 실행할 1~3개 행동 ③ 친구에게 공유하고 싶은 결과 카드'], ['대상', '20~30대(사회초년생 ~ 자산형성기)'], ['비목표', '투자자문, 개별 종목·상품 추천, 신용평가, 금융상품 판매·중개']], [1, 4]),
  H2('1.2 설계 원칙'),
  B('**행동 근거**: 모든 해석에 “어떤 응답에서 그렇게 보는지”를 붙인다. 리포트 ③의 근거 문장은 사용자가 실제로 고른 문항에서만 가져온다.'),
  B('**비난·불안 자극 금지**: 편향은 “누구에게나 있는 뇌의 기본값”으로 설명한다. 점괘·운세체 표현을 쓰지 않는다.'),
  B('**우열 없음**: 모든 유형은 강점 2개로 시작한다. G(침착)와 W(신중)도 둘 다 긍정어로 부른다(W를 ‘불안형’으로 부르지 않음).'),
  B('**상품 권유 금지**: 예금·적금·ISA·연금저축·IRP·적립식 ETF 같은 **카테고리**만 다룬다. 종목·회사·상품 브랜드명 없음.'),
  B('**정보 70 : 위트 30**: 신뢰감 있는 금융 정보에 공유하고 싶은 재미를 더한다. 2인칭 존댓말, 단정 대신 경향(“~할 가능성이 높아요”).'),
  H2('1.3 이론적 배경'),
  P('머니ID의 4축 구조는 MBTI의 4지표(에너지 방향·인식·판단·생활 양식)에서 영감을 받았지만, 성격 자체가 아니라 **금융 행동**을 묻도록 새로 정의했습니다. 여기에 손실·변동 앞의 반응을 묻는 5번째 축(위험반응)을 더해 32유형이 됩니다. 각 축은 행동재무학에서 반복 확인된 편향(군집행동, 확증편향, 과잉확신, 심적회계, 현재편향, 손실회피 등)과 연결됩니다(2.2절).'),
  ...BOX('상표·독립성 고지', [TRADEMARK, '보고서의 “닮은 결” 표기(예: ESTJ-A)는 설명 맥락의 참고용이며, 결과 화면에서도 보조 문구로만 노출합니다.'], 'key'),
  H2('1.4 측정 한계와 대응'),
  ...T(['한계', '내용', '머니ID의 대응'], [
    ['재검사 안정성', '유형 검사는 다시 하면 최소 한 축이 바뀌는 경우가 적지 않다고 보고됨(Pittenger, 1993; 2005)', '결과를 “지금의 경향”으로 표현, 축별 강도 % 표시, 90일 재검사 안내'],
    ['이분법 문제', '대부분의 점수는 양 끝이 아닌 중간에 몰림(Bess & Harvey, 2002)', '강도를 62.5% / 87.5%로 보수 표시, 100% 단정 없음'],
    ['예측력', '성과·적성 예측 근거가 약함(Stein & Swan, 2019)', '유형 간 우열·적성 단정 금지'],
    ['바넘 효과', '누구에게나 맞는 말을 “나 같다”고 느끼는 경향(Forer, 1949)', '모든 주장에 응답 근거 문장을 붙임'],
    ['문항 수', '15문항(축당 3)이라 공식 검사보다 정밀도가 낮음', '한계를 소개 페이지에 숨기지 않고 고지']], [1.1, 2.6, 2.4]),
];

// ── 제2장
const AX = [
  ['정보원천', '돈 정보를 어디서 얻고 확신하나', 'C 커뮤니티형: 사람·커뮤니티·추천에서 빠르게', 'R 리서치형: 혼자 찾아보고 비교·검증'],
  ['판단근거', '무엇을 보고 판단하나', 'D 실적형: 검증된 실적·현재 수치', 'V 비전형: 미래 시나리오·성장 가능성'],
  ['결정기준', '무엇을 기준으로 고르나', 'L 효율형: 기대수익·비용·효율 계산', 'H 가치형: 삶의 목표·사람·가치관'],
  ['운용방식', '돈을 어떻게 굴리나', 'B 설계형: 계획·자동이체·규칙', 'O 기회형: 기회 포착·상황 따라 유연'],
  ['위험반응', '손실·변동 앞에서 어떻게 느끼나', 'G 단단한: 흔들려도 침착, 회복 빠름', 'W 섬세한: 민감하게 감지, 신중하게 방어'],
];
// 화면 라벨과 맞춤
AX.forEach((row, i) => { const a = axes[i]; row[2] = `${a.poles.first.code} ${a.poles.first.label}: ${row[2].split(': ')[1]}`; row[3] = `${a.poles.second.code} ${a.poles.second.label}: ${row[3].split(': ')[1]}`; });
const ch2 = [H1('제2장 머니ID 5축 체계'),
  H2('2.1 5축 정의'),
  ...T(['축', '묻는 것', '첫 번째 극', '두 번째 극'], AX, [0.9, 1.5, 2, 2]),
  P('**표기법**: 기본 코드 4글자 + 하이픈 + 위험반응 1글자 → 예: CVHO-G, RDLB-W. 4번째 축의 글자는 16Personalities의 A(Assertive)와 헷갈리지 않도록 A 대신 **B(Blueprint)**를 씁니다.'),
  ...BOX('왜 ‘안정감’을 결정기준 축에서 뺐나', ['초안의 결정기준 축(수익률 논리 vs 안정감·가치관)은 ‘안정감’이 위험반응 축과 겹쳐 “가치 중심 = 위험 회피”라는 오해를 낳습니다. 안정감을 5번째 축으로 옮겨, “가치관 중심이지만 위험에 침착한 사람(H+G)”과 “계산 중심이지만 손실에 민감한 사람(L+W)”을 구분할 수 있게 했습니다.'], 'info'),
  H2('2.2 축별 행동재무 근거'),
  ...T(['극', '강점이 되는 행동', '빠지기 쉬운 편향', '근거 연구'], [
    ['C 커뮤니티형', '정보 속도, 다양한 관점', '군집행동, FOMO', 'Bikhchandani, Hirshleifer & Welch (1992)'], ['R 리서치형', '독립적 검증, 유행 거리두기', '확증편향, 결정 지연(현상유지)', 'Nickerson (1998)'],
    ['D 실적형', '과장된 이야기에 덜 휘둘림', '앵커링, 최신편향', 'Tversky & Kahneman (1974)'], ['V 비전형', '장기 추세·구조 변화 포착', '내러티브 편향, 낙관 편향', 'Shiller (2017)'],
    ['L 효율형', '비용·수수료·세금 계산', '과잉확신, 과잉매매', 'Barber & Odean (2000, 2001)'], ['H 가치형', '목표 기반 저축 동기, 관계 자산', '심적회계, 관계 지출 경계 흐림', 'Thaler (1999)'],
    ['B 설계형', '자동화로 꾸준함 확보', '현상유지 편향, 매몰비용', 'Samuelson & Zeckhauser (1988); Madrian & Shea (2001)'], ['O 기회형', '기회 포착, 상황 적응', '현재편향, 충동 지출', 'Laibson (1997)'],
    ['G 단단한', '변동장에서 계획 유지', '위험 과소평가, 처분효과', 'Shefrin & Statman (1985)'], ['W 섬세한', '위험 조기 감지, 방어 준비', '손실회피, 근시안적 손실회피', 'Kahneman & Tversky (1979); Benartzi & Thaler (1995)']], [1.1, 1.8, 1.8, 2.3]),
  H2('2.3 공통 설계 — 머니ID 워터폴'),
  P('모든 유형의 30일 액션과 포트폴리오 ‘성격’은 아래 순서 위에 자리를 둡니다. 유형은 **순서가 아니라 실행 방식**을 바꿉니다(예: 설계형은 자동이체로, 기회형은 챌린지로).'),
  ...T(['단계', '내용', '대표 카테고리'], [['0', '한 장 재무상태표·현금흐름표: 자산·부채·월 고정/변동 지출 파악', '가계부·엑셀'], ['1', '지출 통제: 통장 쪼개기(급여·고정·변동·비상)', '수시입출금 통장, 파킹형 통장'], ['2', '비상자금: 월 생활비 3~6개월분(일반적으로 권장되는 범위)', '파킹형 통장, CMA, 단기 예금'], ['3', '고금리 부채 상환', '—'], ['4', '절세계좌', 'ISA, 연금저축, IRP'], ['5', '장기 적립', '적립식 글로벌 인덱스 ETF, TDF']], [0.6, 3.2, 2.2]),
];

// ── 제3장
const qRows = Q.questions.map((q, i) => { const a = axisById[q.axis]; return [`${i + 1}`, `${a.name}${q.reverse ? '\n(역채점)' : ''}`, q.domain, q.text, `${q.options.A.label}\n→ ${q.options.A.pole} ${poleLabel(q.axis, q.options.A.pole)}`, `${q.options.B.label}\n→ ${q.options.B.pole} ${poleLabel(q.axis, q.options.B.pole)}`]; });
const ch3 = [H1('제3장 문항과 채점'),
  H2('3.1 문항 설계 규칙'),
  ...T(['규칙', '적용'], [['문항 수·형식', '15문항(5축 × 3), A/B 양자택일, “모르겠음” 없음'], ['서술', '성격을 직접 묻지 않고 구체적 돈 상황(금액·장면)을 제시'], ['장면 중복 최소화', '15문항이 서로 다른 15개 생활 장면을 다룸'], ['배치', '축이 1→5 순으로 돌아가며 출제, 연속 두 문항이 같은 축이 되지 않음'], ['역채점', '축당 1문항(4·7·9·10·11번 중 해당 축 문항)은 A가 두 번째 극 → 습관적 A 선택이 한쪽으로 몰리지 않음'], ['응원 문구', '5·10·13번 문항 뒤 3회']], [1.3, 4]),
  H2('3.2 15문항 전문'),
  ...T(['번호', '축', '장면', '질문', 'A 선택지', 'B 선택지'], qRows, [0.45, 0.9, 0.9, 2.4, 1.75, 1.75], { plainFirst: false }),
  H3('응원 문구'),
  ...Q.interstitials.map((x) => B(`${x.afterQuestion}번 문항 뒤 — “${x.text}”`)),
  H2('3.3 채점 방법'),
  ...[ '축마다 3문항에서 사용자가 고른 선택지의 극(예: C 또는 R)을 셉니다. 역채점은 선택지 데이터에 이미 반영돼 있어 별도 뒤집기 계산이 없습니다.', '더 많이 고른 극이 그 축의 결과입니다. 앞 4축의 글자를 이어 기본 코드(예: CDLB), 5번째 축이 위험반응(G/W)이 되어 CDLB-G처럼 표기합니다.', '결과는 서버에서 다시 계산해 저장합니다. 브라우저가 보낸 결과 값은 쓰지 않습니다(조작 방지).'].map((s) => B(s)),
  H2('3.4 성향 강도 산식'),
  P('**강도 = (k + 0.5) ÷ (n + 1) × 100** (k = 우세한 극을 고른 문항 수, n = 축 문항 수 3)'),
  ...T(['응답', '계산', '강도', '화면 표현'], [['3 : 0', '3.5 ÷ 4', '87.5%', '뚜렷함 — “확실한 리서치형이에요”'], ['2 : 1', '2.5 ÷ 4', '62.5%', '살짝 — “리서치형 쪽으로 살짝 기울어 있어요”'], ['(동점)', '—', '50%', '균형 — “양쪽이 비슷해요”(현재 구조에선 발생하지 않음)']], [1, 1, 1, 3]),
  P('단순 비율이면 3:0이 100%가 되어 “완전한 리서치형”처럼 과장됩니다. 0.5와 1을 더하는 라플라스 평활화는 문항이 적을수록 50% 쪽으로 당겨 보수적으로 보여 주고, 문항이 늘면 자동으로 단순 비율에 가까워집니다. 게이지는 두 극에 같은 무게의 색을 써 어느 쪽이 좋다는 인상을 주지 않습니다.'),
  H2('3.5 동점 처리 규칙(대비용)'),
  P('축당 3문항·전부 필수 구조에서는 동점이 생기지 않습니다. 향후 문항 수를 짝수로 바꿀 때를 대비해 ① 역채점 문항의 응답을 따르고 ② 여러 개면 마지막 역채점 문항 ③ 없으면 첫 번째 극에 강도 50%(균형)로 표시하는 규칙을 정해 두었습니다.'),
  H2('3.6 사회적 바람직성 점검'),
  P('한쪽 선택지가 “더 바람직한 사람”처럼 보이면 응답이 쏠립니다. 초안에서 6개 문항을 고쳤습니다.'),
  ...T(['문항', '초안', '문제', '수정'], [['5번', '“불안해서 일부를 판다”', '‘불안’이 부정적으로 읽힘', '“원인을 확인하고 비중을 줄일지 점검한다”'], ['8번', '“주고받은 금액을 따져 정한다”', '계산적인 사람처럼 보임', '“이번 달 예산 안에서 적정한 금액”'], ['14번', '“기분 좋게 그냥 산다”', '충동구매로 읽힘', '“어차피 살 거라면 지금이 이득이니 산다”'], ['4번', '“쓰고 싶은 데 쓴다”', '무계획처럼 보임', '“일단 두고, 필요한 곳이나 좋은 기회가 생기면 쓴다”'], ['10번', '“신경 쓰지 않는다”', '무관심처럼 보임', '“늘 있는 이야기라 평소 계획대로 간다”'], ['15번', '“무서워서 그만둔다”', '회피로 읽힘', '“손실 이유를 정리할 때까지 잠시 멈춘다”']], [0.6, 1.9, 1.5, 2.4]),
  ...BOX('출시 후 모니터링 규칙', ['• 문항별 A/B 응답 비율 중 어느 쪽이든 **75%를 넘으면** 문구를 수정합니다(개인정보 없이 응답 데이터로 집계).', '• 32유형 분포에서 특정 유형이 **10%를 넘거나 0.5% 미만**이면 해당 축 문항을 재검토합니다(균등 기준 1유형 ≈ 3.1%).', '• 문항을 바꾸면 버전을 올리고, 응답마다 당시 문항 버전을 함께 저장합니다.'], 'tip'),
];

// ── 제4장
const ch4 = [H1('제4장 리포트 설계'),
  H2('4.1 9블록 구성'),
  ...T(['블록', '내용', 'G/W 변형'], [['① 헤드라인', '유형 이름 — 한 줄 소개', '—'], ['② 나의 돈 관리 성향', '돈에 대한 태도를 비유와 응답 경향으로 설명', '—'], ['③ 다섯 가지 성향 분석', '축마다 〔응답 근거 문장〕 + 유형 고유 해석 1문장', '위험반응 줄'], ['④ 나의 강점', '강점 2개', '—'], ['⑤ 주의할 습관', '“뇌의 기본값” 안내 + 편향 2개(기본) + 1개(변형)', '세 번째 습관'], ['⑥ 포트폴리오 ‘성격’', '저축액을 나누는 칸 예시(비중·카테고리) + 고정 안내문', '—'], ['⑦ 30일 액션', '체크리스트 3개(기본 2 + 변형 1)', '세 번째 액션'], ['⑧ 잘 맞는 유형', '잘 맞는 유형 1 · 서로 보완하는 유형 1', '—'], ['⑨ 통계 한 스푼', '출처가 확인된 연구·공공 통계 1개 + 실천 연결', '—']], [1.4, 3.4, 1.2]),
  H2('4.2 응답 근거 문장 방식'),
  P('리포트 ③의 〔응답 근거 문장〕 자리에는 사용자가 **그 축에서 결과로 판정된 극을 실제로 고른 문항**의 문장이 들어갑니다. 역채점 문항을 우선하고, 없으면 번호가 빠른 문항 1개를 고릅니다. 실제 고른 답만 인용하므로 항상 사실이며, 30개 문장(15문항 × 2극)을 16개 리포트가 함께 씁니다(부록 A).'),
  ...BOX('예시 — CDLB 리포트의 정보원천 줄', [`**정보원천 · C 커뮤니티형**: ${C.evidence.q01.C} 좋은 방법을 빨리 가져오는 힘이 있어요.`, '→ 앞 문장은 사용자 응답에서, 뒤 문장은 유형 리포트에서 옵니다.'], 'key'),
  H2('4.3 분량과 품질 기준'),
  ...T(['기준', '내용'], [['분량', '사용자 1명이 보는 본문(기본 + 해당 변형 + 근거 문장 5개) 900~1,300자(공백 포함)'], ['중복', '리포트 간 15자 이상 같은 문장 0건(자동 점검 스크립트)'], ['편향 조합', '기본 편향 2개 조합이 16유형 모두 서로 다름'], ['통계', '공공기관·학술 출처와 기준연도 명시, 출처 없는 통계 금지'], ['고정 안내문', '⑥ 표 위·아래 안내와 면책 문구는 앱이 모든 리포트에 고정 삽입']], [1.2, 4]),
];

// ── 제5장 유형별 리포트 전문
const ch5 = [H1('제5장 16유형 리포트 전문 (G/W 변형 포함)'),
  P('16개 기본 유형을 판단근거·운용방식·결정기준 조합에 따라 네 묶음으로 나눠 싣습니다. 각 유형은 요약 카드 → 리포트 9블록 순서입니다.'),
  ...BOX('읽는 법', [`• ${'〔응답 근거 문장〕'}: 사용자 응답에 따라 부록 A의 문장 중 하나가 들어갑니다.`, '• **G형 단단한** / **W형 섬세한** 표시가 붙은 줄은 해당 위험반응 결과를 받은 사용자에게만 보입니다. 표시가 없는 줄은 G·W 공통입니다.', '• 따라서 한 사용자가 보는 30일 액션은 언제나 3개, 주의할 습관은 3개입니다.'], 'info'),
];
let n = 0;
for (const [gname, codes] of GROUPS) {
  ch5.push(H2(`5.${GROUPS.findIndex((g) => g[0] === gname) + 1} ${gname}`, { newPage: n > 0 }));
  for (const k of codes) {
    const rep = REP[k]; n++;
    const pr = pairs(rep);
    const strengths = boldItems(blockText(rep, 4, null));
    const habitsBase = boldItems(rep.blocks[4].segments.filter((s) => s.variant === null).map((s) => s.markdown).join('\n'));
    const habitG = boldItems(blockText(rep, 5, 'G')).slice(-1)[0], habitW = boldItems(blockText(rep, 5, 'W')).slice(-1)[0];
    const letters = k.split('').map((ch, i) => `${ch} ${poleLabel(axes[i].id, ch)}`).join(' · ');
    ch5.push(new Paragraph({ children: [r(`${k}  `, { size: 30, bold: true, color: NAVY }), r(rep.nickname, { size: 27, bold: true, color: NAVY })], spacing: { before: 200, after: 60 }, keepNext: true, pageBreakBefore: codes.indexOf(k) > 0, border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: LINE, space: 4 } } }));
    ch5.push(P(`“${rep.catchphrase}”`, { color: GRAY, after: 80 }));
    ch5.push(...T(['항목', '내용'], [
      ['성향 구성', letters],
      ['32유형', `${k}-G 단단한 ${rep.nickname}  /  ${k}-W 섬세한 ${rep.nickname}`],
      ['강점', strengths.join(' · ')],
      ['주의할 습관', `${habitsBase.join(' · ')}  +  G형: ${habitG} / W형: ${habitW}`],
      ['잘 맞는 유형', pr.good], ['서로 보완하는 유형', pr.comp],
      ['닮은 결(설명용)', refAT(rep.ref)],
    ], [1.2, 4], { firstFill: true }));
    for (let no = 2; no <= 9; no++) ch5.push(...renderBlock(rep, no));
  }
}

// ── 제6장 유형 관계·통계
const ch6 = [H1('제6장 유형 간 관계와 통계 출처'),
  H2('6.1 잘 맞는 유형 · 서로 보완하는 유형'),
  P('“잘 맞는 유형”은 강점이 잘 맞물리는 관계, “서로 보완하는 유형”은 관점이 달라 함께할 때 서로의 사각지대를 채워 주는 관계입니다. ‘상극’ 같은 부정적 표현은 쓰지 않습니다.'),
  ...T(['유형', '잘 맞는 유형', '서로 보완하는 유형'], ORDER.map((k) => { const p = pairs(REP[k]); return [`${k} ${REP[k].nickname}`, p.good, p.comp]; }), [2, 2, 2]),
  H2('6.2 유형별 통계 한 스푼 출처'),
  ...T(['유형', '출처'], ORDER.map((k) => [k, sourceOf(REP[k])]), [0.8, 5]),
];

// ── 부록
const evRows = [];
for (const q of Q.questions) { const ev = C.evidence[q.id]; if (!ev) continue; const a = axisById[q.axis];
  for (const pole of [a.poles.first.code, a.poles.second.code]) if (ev[pole]) evRows.push([`${Q.questions.indexOf(q) + 1}${q.reverse ? '*' : ''}`, a.name, `${pole} ${poleLabel(q.axis, pole)}`, ev[pole]]); }
const appx = [H1('부록 A. 응답 근거 문장 30개'),
  P('리포트 ③에 들어가는 문장 전체입니다. * 표시는 역채점 문항(같은 축에서 우선 선택).'),
  ...T(['문항', '축', '극', '근거 문장'], evRows, [0.6, 0.9, 1.2, 4.3]),
  H1('부록 B. 참고문헌'),
  ...['Barber, B. M., & Odean, T. (2000). Trading is hazardous to your wealth. Journal of Finance, 55(2), 773–806.', 'Barber, B. M., & Odean, T. (2001). Boys will be boys: Gender, overconfidence, and common stock investment. Quarterly Journal of Economics, 116(1), 261–292.', 'Benartzi, S., & Thaler, R. H. (1995). Myopic loss aversion and the equity premium puzzle. Quarterly Journal of Economics, 110(1), 73–92.', 'Bess, T. L., & Harvey, R. J. (2002). Bimodal score distributions and the Myers-Briggs Type Indicator: Fact or artifact? Journal of Personality Assessment, 78(1), 176–186.', 'Bikhchandani, S., Hirshleifer, D., & Welch, I. (1992). A theory of fads, fashion, custom, and cultural change as informational cascades. Journal of Political Economy, 100(5), 992–1026.', 'Forer, B. R. (1949). The fallacy of personal validation: A classroom demonstration of gullibility. Journal of Abnormal and Social Psychology, 44(1), 118–123.', 'Kahneman, D., & Tversky, A. (1979). Prospect theory: An analysis of decision under risk. Econometrica, 47(2), 263–291.', 'Laibson, D. (1997). Golden eggs and hyperbolic discounting. Quarterly Journal of Economics, 112(2), 443–478.', 'Madrian, B. C., & Shea, D. F. (2001). The power of suggestion: Inertia in 401(k) participation and savings behavior. Quarterly Journal of Economics, 116(4), 1149–1187.', 'McCrae, R. R., & Costa, P. T., Jr. (1989). Reinterpreting the Myers-Briggs Type Indicator from the perspective of the five-factor model of personality. Journal of Personality, 57(1), 17–40.', 'Nickerson, R. S. (1998). Confirmation bias: A ubiquitous phenomenon in many guises. Review of General Psychology, 2(2), 175–220.', 'Pittenger, D. J. (1993). The utility of the Myers-Briggs Type Indicator. Review of Educational Research, 63(4), 467–488.', 'Pittenger, D. J. (2005). Cautionary comments regarding the Myers-Briggs Type Indicator. Consulting Psychology Journal: Practice and Research, 57(3), 210–221.', 'Samuelson, W., & Zeckhauser, R. (1988). Status quo bias in decision making. Journal of Risk and Uncertainty, 1(1), 7–59.', 'Shefrin, H., & Statman, M. (1985). The disposition to sell winners too early and ride losers too long. Journal of Finance, 40(3), 777–790.', 'Shiller, R. J. (2017). Narrative economics. American Economic Review, 107(4), 967–1004.', 'Stein, R., & Swan, A. B. (2019). Evaluating the validity of Myers-Briggs Type Indicator theory. Social and Personality Psychology Compass, 13(2), e12434.', 'Thaler, R. H. (1999). Mental accounting matters. Journal of Behavioral Decision Making, 12(3), 183–206.', 'Tversky, A., & Kahneman, D. (1974). Judgment under uncertainty: Heuristics and biases. Science, 185(4157), 1124–1131.'].map((s) => P(s, { size: 19, indent: { left: 360, hanging: 360 }, after: 60 })),
  P('※ 서지 정보는 원문 대조 전 기준입니다. 유형별 리포트 ⑨의 통계 출처는 6.2절에 있습니다.', { size: 18, color: GRAY }),
  H1('부록 C. 고정 안내 문구'),
  ...T(['위치', '문구'], [['결과·리포트·이메일 면책(고정)', DISCLAIMER], ['상표·독립성 고지', TRADEMARK], ['⑥ 표 위', PF_TOP], ['⑥ 표 아래', PF_BOTTOM]], [1.4, 4]),
];

const doc = new Document({
  features: { updateFields: true }, creator: '미래이음랩', title: '머니ID 32유형 진단 보고서',
  styles: { default: { document: { run: { font: FONT, size: 21, color: '000000' }, paragraph: { spacing: { line: 300, lineRule: LineRuleType.AUTO } } } },
    paragraphStyles: [
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 30, bold: true, color: NAVY }, paragraph: { spacing: { before: 120, after: 220 }, keepNext: true, outlineLevel: 0 } },
      { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 24, bold: true, color: NAVY }, paragraph: { spacing: { before: 280, after: 120 }, keepNext: true, outlineLevel: 1 } },
      { id: 'Heading3', name: 'Heading 3', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 21, bold: true, color: BLUE }, paragraph: { spacing: { before: 180, after: 70 }, keepNext: true, outlineLevel: 2 } }] },
  numbering: { config: numberingConfigs },
  sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1440, bottom: 1440, left: 1440, right: 1440 } } },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [r('머니ID 32유형 진단 보고서 | ', { size: 17, color: GRAY }), new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 17, color: GRAY })] })] }) },
    children: [...cover, ...toc, ...summary, ...ch1, ...ch2, ...ch3, ...ch4, ...ch5, ...ch6, ...appx] }],
});
Packer.toBuffer(doc).then((b) => { fs.writeFileSync(path.resolve(__dirname, '../머니ID_32유형_진단보고서.docx'), b); console.log('written', b.length); });
