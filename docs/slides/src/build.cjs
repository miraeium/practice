// 머니코드 안내 슬라이드 4장 (강의·세미나 화면용 16:9)
// 규칙: A안 머니코드 브랜드 — 앱 토큰(네이비 #1C2541 + 민트 #5BC0BE), Pretendard, S5 벤토 + S4 데이터
// 실행: (pptxgenjs·qrcode 설치된 곳에서) NODE_PATH=<node_modules> node docs/slides/src/build.cjs
const fs = require('fs');
const path = require('path');
const pptxgen = require('pptxgenjs');
const QRCode = require('qrcode');

const ROOT = path.resolve(__dirname, '../../..');
const C = JSON.parse(fs.readFileSync(path.join(ROOT, 'lib/content/generated/content.json'), 'utf8'));
const copy = fs.readFileSync(path.join(ROOT, 'lib/copy.ts'), 'utf8');
const DISCLAIMER = copy.match(/DISCLAIMER_FULL\s*=\s*\n?\s*'([^']+)'/)[1];
const URL = 'https://moneycode.miraeium.com';
const URL_SHORT = 'moneycode.miraeium.com';

// 앱 globals.css 토큰
const K = { ink: '0B132B', navy: '1C2541', muted: '3A506B', mint: '5BC0BE', mintText: '23716F', mintSoft: 'D6EFEE', surface: 'F0F7F7', border: 'D3DEE5', track: 'D9E3EA', noticeBg: 'FFF8E6', noticeText: '5C4400', white: 'FFFFFF' };
const F = 'Pretendard';
const W = 13.333, H = 7.5, MX = 0.7;

const pptx = new pptxgen();
pptx.layout = 'LAYOUT_WIDE';
pptx.title = '머니코드 안내';
pptx.company = '머니코드';

const t = (s, text, o) => s.addText(text, { fontFace: F, color: K.ink, margin: 0, valign: 'top', ...o });
const eyebrow = (s, text, y = 0.55, dark = false) => {
  s.addShape(pptx.ShapeType.rect, { x: MX, y: y + 0.11, w: 0.35, h: 0.04, fill: { color: K.mint }, line: { type: 'none' } });
  t(s, text, { x: MX + 0.5, y, w: 8, h: 0.26, fontSize: 13, bold: true, color: dark ? K.mint : K.mintText, charSpacing: 2 });
};
const footer = (s, page, dark = false) => {
  t(s, '머니코드  ·  ' + URL_SHORT, { x: MX, y: H - 0.45, w: 6, h: 0.22, fontSize: 10, color: dark ? 'A9B6C8' : K.muted });
  t(s, `${page} / 4`, { x: W - MX - 1, y: H - 0.45, w: 1, h: 0.22, fontSize: 10, align: 'right', color: dark ? 'A9B6C8' : K.muted });
};
const R = (o) => ({ fill: { color: o.fill }, line: o.line ? { color: o.line, width: 0.75 } : { type: 'none' }, rectRadius: o.r ?? 0.18 });

async function main() {
  const rdlb = C.reports.RDLB;
  const axes = C.questions.axes;
  const evidence = C.evidence;
  const qrPng = await QRCode.toDataURL(URL, { margin: 1, width: 600, color: { dark: '#' + K.navy, light: '#FFFFFF' } });

  // ── 1. 관심 끌기 (다크)
  {
    const s = pptx.addSlide();
    s.background = { color: K.navy };
    // 모티프: 옅은 원
    s.addShape(pptx.ShapeType.ellipse, { x: 8.6, y: -1.6, w: 6.2, h: 6.2, fill: { color: '24305A' }, line: { type: 'none' } });
    s.addShape(pptx.ShapeType.ellipse, { x: 10.4, y: 3.9, w: 4.2, h: 4.2, fill: { color: '222D53' }, line: { type: 'none' } });
    eyebrow(s, 'MONEYCODE  ·  금융 성향 진단', 0.7, true);
    t(s, '월급이 들어온 날,\n내 돈은 어디로 먼저 가나요?', { x: MX, y: 1.25, w: 8.2, h: 1.9, fontSize: 40, bold: true, color: K.white, lineSpacingMultiple: 1.15 });
    t(s, '답하는 방식에 따라 돈 습관의 코드가 달라져요.\n비난 없이 내 패턴을 이해하고, 30일 안에 해 볼 행동을 받아 보세요.', { x: MX, y: 3.25, w: 8, h: 0.9, fontSize: 18, color: 'C9D3E3', lineSpacingMultiple: 1.3 });
    // 큰 숫자 3개 (한 줄 스트립)
    const stats = [['15', '문항', 'A/B 중 하나만 고르기'], ['100', '초', '천천히 해도 2분이면 충분'], ['32', '유형', '16가지 기본형 × 위험반응 2']];
    stats.forEach(([n, u, d], i) => {
      const x = MX + i * 2.85;
      if (i) s.addShape(pptx.ShapeType.line, { x: x - 0.3, y: 4.75, w: 0, h: 1.3, line: { color: '3A4A75', width: 0.75 } });
      s.addText([
        { text: n, options: { fontSize: 66, bold: true, color: i === 2 ? K.mint : K.white } },
        { text: ' ' + u, options: { fontSize: 22, bold: true, color: 'C9D3E3' } },
      ], { x, y: 4.55, w: 2.6, h: 1.0, fontFace: F, margin: 0, valign: 'bottom' });
      t(s, d, { x, y: 5.65, w: 2.6, h: 0.35, fontSize: 14, color: 'A9B6C8' });
    });
    // 오른쪽: 결과 카드 미리보기
    s.addShape(pptx.ShapeType.roundRect, { x: 9.35, y: 1.35, w: 3.3, h: 4.5, ...R({ fill: K.white, r: 0.22 }) });
    t(s, '나의 머니코드', { x: 9.65, y: 1.65, w: 2.7, h: 0.3, fontSize: 13, bold: true, color: K.mintText });
    t(s, '????-?', { x: 9.65, y: 2.05, w: 2.7, h: 0.75, fontSize: 40, bold: true, color: K.navy });
    t(s, '15문항을 마치면\n여기에 내 유형이 떠요', { x: 9.65, y: 2.9, w: 2.7, h: 0.7, fontSize: 14, color: K.muted, lineSpacingMultiple: 1.25 });
    [0.62, 0.88, 0.62, 0.88, 0.62].forEach((v, i) => {
      const y = 3.85 + i * 0.36;
      s.addShape(pptx.ShapeType.roundRect, { x: 9.65, y, w: 2.7, h: 0.14, ...R({ fill: K.track, r: 0.07 }) });
      s.addShape(pptx.ShapeType.roundRect, { x: 9.65, y, w: 2.7 * v, h: 0.14, ...R({ fill: i === 1 ? K.mint : K.navy, r: 0.07 }) });
    });
    footer(s, 1, true);
  }

  // ── 2. 원리: 5축 → 32유형
  {
    const s = pptx.addSlide();
    s.background = { color: K.white };
    eyebrow(s, 'HOW IT WORKS  ·  5가지 축');
    t(s, '다섯 가지 돈 습관 축의 조합이\n나만의 32유형을 만들어요', { x: MX, y: 0.95, w: 11, h: 1.3, fontSize: 32, bold: true, color: K.navy, lineSpacingMultiple: 1.1 });
    t(s, '축마다 3문항씩, 더 많이 고른 쪽이 내 성향이 돼요. 두 극 사이에 우열은 없어요.', { x: MX, y: 2.3, w: 11, h: 0.4, fontSize: 18, color: K.muted });
    const desc = { info: '돈 정보를 어디서 얻나요?', basis: '무엇을 보고 판단하나요?', decide: '무엇을 기준으로 정하나요?', manage: '돈을 어떻게 굴리나요?', risk: '손실 앞에서 어떻게 반응하나요?' };
    const y0 = 2.95, rowH = 0.68, lx = MX, lw = 7.6;
    axes.forEach((a, i) => {
      const y = y0 + i * rowH;
      const isRisk = a.id === 'risk';
      if (isRisk) s.addShape(pptx.ShapeType.roundRect, { x: lx - 0.12, y: y - 0.06, w: lw + 0.24, h: rowH - 0.04, ...R({ fill: K.surface, r: 0.12 }) });
      else s.addShape(pptx.ShapeType.line, { x: lx, y: y + rowH - 0.1, w: lw, h: 0, line: { color: K.border, width: 0.75 } });
      t(s, String(i + 1).padStart(2, '0'), { x: lx, y: y + 0.08, w: 0.5, h: 0.4, fontSize: 15, bold: true, color: K.mintText });
      t(s, a.name, { x: lx + 0.5, y: y + 0.02, w: 1.6, h: 0.3, fontSize: 18, bold: true, color: K.navy });
      t(s, desc[a.id], { x: lx + 0.5, y: y + 0.31, w: 2.6, h: 0.25, fontSize: 11.5, color: K.muted });
      const pill = (x, p) => s.addText([{ text: p.code + ' ', options: { bold: true, color: K.navy } }, { text: p.label, options: { color: K.ink } }], { x, y: y + 0.08, w: 2.0, h: 0.4, fontFace: F, fontSize: 15, margin: 0, align: 'center', valign: 'middle', shape: pptx.ShapeType.roundRect, rectRadius: 0.2, fill: { color: K.white }, line: { color: K.border, width: 0.75 } });
      pill(3.4, a.poles.first);
      t(s, '↔', { x: 5.45, y: y + 0.1, w: 0.4, h: 0.35, fontSize: 16, align: 'center', color: K.muted });
      pill(5.9, a.poles.second);
    });
    // 오른쪽: 등식
    const ex = 8.95;
    s.addShape(pptx.ShapeType.roundRect, { x: ex, y: 2.9, w: 3.7, h: 3.55, ...R({ fill: K.navy, r: 0.22 }) });
    t(s, '01~04 축', { x: ex + 0.35, y: 3.15, w: 3, h: 0.3, fontSize: 14, bold: true, color: K.mint });
    s.addText([{ text: '2×2×2×2 = ', options: { fontSize: 22, color: 'C9D3E3' } }, { text: '16', options: { fontSize: 34, bold: true, color: K.white } }], { x: ex + 0.35, y: 3.45, w: 3.1, h: 0.6, fontFace: F, margin: 0, valign: 'middle' });
    t(s, '05 위험반응 G 단단한 / W 섬세한', { x: ex + 0.35, y: 4.2, w: 3.1, h: 0.3, fontSize: 14, bold: true, color: K.mint });
    s.addText([{ text: '16 × 2 = ', options: { fontSize: 22, color: 'C9D3E3' } }, { text: '32', options: { fontSize: 54, bold: true, color: K.mint } }, { text: ' 유형', options: { fontSize: 20, bold: true, color: K.white } }], { x: ex + 0.35, y: 4.5, w: 3.1, h: 0.9, fontFace: F, margin: 0, valign: 'middle' });
    t(s, '예) R·D·L·B + G  →  RDLB-G', { x: ex + 0.35, y: 5.6, w: 3.1, h: 0.3, fontSize: 14, color: 'C9D3E3' });
    footer(s, 2);
  }

  // ── 3. 결과 예시: RDLB 원칙형 금고지기
  {
    const s = pptx.addSlide();
    s.background = { color: K.white };
    eyebrow(s, 'EXAMPLE  ·  결과 예시');
    t(s, '결과는 유형 카드와 근거, 30일 액션으로 나와요', { x: MX, y: 0.95, w: 11.9, h: 0.65, fontSize: 32, bold: true, color: K.navy });
    // 왼쪽 유형 카드
    const cx = MX, cy = 1.95, cw = 4.1, ch = 4.6;
    s.addShape(pptx.ShapeType.roundRect, { x: cx, y: cy, w: cw, h: ch, ...R({ fill: K.navy, r: 0.22 }) });
    t(s, '예시 유형', { x: cx + 0.35, y: cy + 0.3, w: 3, h: 0.3, fontSize: 13, bold: true, color: K.mint });
    t(s, 'RDLB-G', { x: cx + 0.35, y: cy + 0.62, w: 3.5, h: 0.85, fontSize: 48, bold: true, color: K.white });
    t(s, rdlb.nickname, { x: cx + 0.35, y: cy + 1.5, w: 3.5, h: 0.5, fontSize: 26, bold: true, color: K.white });
    t(s, `“${rdlb.catchphrase}”`, { x: cx + 0.35, y: cy + 2.05, w: 3.5, h: 0.4, fontSize: 16, color: 'C9D3E3' });
    const gauges = [['R 리서치형', 0.875], ['D 실적형', 0.625], ['L 효율형', 0.625], ['B 설계형', 0.875], ['G 단단한', 0.625]];
    gauges.forEach(([lab, v], i) => {
      const y = cy + 2.7 + i * 0.37;
      t(s, lab, { x: cx + 0.35, y: y - 0.04, w: 1.3, h: 0.25, fontSize: 12, color: 'C9D3E3' });
      s.addShape(pptx.ShapeType.roundRect, { x: cx + 1.65, y, w: 1.75, h: 0.14, ...R({ fill: '3A4A75', r: 0.07 }) });
      s.addShape(pptx.ShapeType.roundRect, { x: cx + 1.65, y, w: 1.75 * v, h: 0.14, ...R({ fill: K.mint, r: 0.07 }) });
      t(s, v > 0.8 ? '뚜렷함' : '살짝', { x: cx + 3.45, y: y - 0.04, w: 0.6, h: 0.25, fontSize: 11, color: K.white, align: 'right' });
    });
    // 오른쪽 벤토 3칸
    const bx = 5.15, bw = W - MX - bx;
    // (1) 응답 근거
    s.addShape(pptx.ShapeType.roundRect, { x: bx, y: cy, w: bw, h: 1.35, ...R({ fill: K.mintSoft, r: 0.18 }) });
    t(s, '왜 이 유형일까? — 내 응답이 근거가 돼요', { x: bx + 0.3, y: cy + 0.22, w: bw - 0.6, h: 0.3, fontSize: 14, bold: true, color: K.mintText });
    t(s, `“${evidence.q01.R}”`, { x: bx + 0.3, y: cy + 0.58, w: bw - 0.6, h: 0.6, fontSize: 16, bold: true, color: K.navy });
    // (2) 강점 2
    const hy = cy + 1.55, hw = (bw - 0.25) / 2, hh = 3.05;
    s.addShape(pptx.ShapeType.roundRect, { x: bx, y: hy, w: hw, h: hh, ...R({ fill: K.white, line: K.border, r: 0.18 }) });
    t(s, '나의 강점', { x: bx + 0.3, y: hy + 0.25, w: hw - 0.6, h: 0.3, fontSize: 14, bold: true, color: K.mintText });
    [['끊기지 않는 자동이체', '시간과 복리가 일하게 만드는 습관'], ['비용 레이더', '0.1%p 금리 차이와 숨은 수수료를 놓치지 않아요']].forEach(([a, b], i) => {
      const y = hy + 0.7 + i * 1.15;
      t(s, a, { x: bx + 0.3, y, w: hw - 0.6, h: 0.35, fontSize: 18, bold: true, color: K.navy });
      t(s, b, { x: bx + 0.3, y: y + 0.4, w: hw - 0.6, h: 0.6, fontSize: 14, color: K.muted, lineSpacingMultiple: 1.2 });
    });
    // (3) 30일 액션
    const ax = bx + hw + 0.25;
    s.addShape(pptx.ShapeType.roundRect, { x: ax, y: hy, w: hw, h: hh, ...R({ fill: K.surface, r: 0.18 }) });
    t(s, '30일 액션', { x: ax + 0.3, y: hy + 0.25, w: hw - 0.6, h: 0.3, fontSize: 14, bold: true, color: K.mintText });
    ['보유 계좌의 금리·수수료를 표 한 장에 정리하기', '예적금 만기일 2주 전에 캘린더 알림 걸기', '투자 자산마다 “-15%면 점검” 기준선 적어두기'].forEach((a, i) => {
      const y = hy + 0.72 + i * 0.8;
      s.addShape(pptx.ShapeType.roundRect, { x: ax + 0.3, y: y + 0.04, w: 0.26, h: 0.26, ...R({ fill: K.white, line: K.mintText, r: 0.05 }) });
      t(s, a, { x: ax + 0.7, y, w: hw - 1.0, h: 0.65, fontSize: 15, color: K.ink, lineSpacingMultiple: 1.15 });
    });
    t(s, '※ 예시 응답 기준. 실제 리포트는 9가지 분석(강점·주의할 습관·포트폴리오 성격·잘 맞는 유형·통계 한 스푼 등)으로 구성돼요.  ' + DISCLAIMER, { x: MX, y: 6.78, w: W - 2 * MX, h: 0.4, fontSize: 10, color: K.muted, lineSpacingMultiple: 1.15 });
  }

  // ── 4. 사용 방법
  {
    const s = pptx.addSlide();
    s.background = { color: K.white };
    eyebrow(s, 'HOW TO  ·  사용 방법');
    t(s, 'QR을 찍고 100초면 내 머니코드가 나와요', { x: MX, y: 0.95, w: 11.9, h: 0.65, fontSize: 32, bold: true, color: K.navy });
    const steps = [
      ['접속', 'QR을 찍거나\n주소창에 입력', '앱 설치 없이 바로'],
      ['15문항 응답', '돈 상황마다\nA/B 중 하나 선택', '약 100초'],
      ['리포트 받기', '이름·이메일을 남기면\n전체 리포트 + 메일 발송', '건너뛰면 요약만'],
      ['공유하기', '결과 카드를\n친구에게 공유', '친구 유형과 비교'],
    ];
    const sx = MX, sw = 2.0, gap = 0.12, sy = 1.95;
    steps.forEach(([title, body, tag], i) => {
      const x = sx + i * (sw + gap);
      const last = i === 3;
      s.addShape(i === 0 ? pptx.ShapeType.homePlate : pptx.ShapeType.chevron, { x, y: sy, w: sw + 0.25, h: 0.62, fill: { color: i === 2 ? K.navy : ['3A506B', '2C3B5E', K.navy, '0B132B'][i] }, line: { type: 'none' } });
      t(s, `STEP 0${i + 1}`, { x: x + (i ? 0.35 : 0.2), y: sy + 0.17, w: 1.6, h: 0.3, fontSize: 14, bold: true, color: last || i === 2 ? K.mint : K.white });
      t(s, title, { x: x + 0.05, y: sy + 0.9, w: sw, h: 0.4, fontSize: 20, bold: true, color: K.navy });
      t(s, body, { x: x + 0.05, y: sy + 1.38, w: sw, h: 0.9, fontSize: 14.5, color: K.muted, lineSpacingMultiple: 1.25 });
      s.addText(tag, { x: x + 0.05, y: sy + 2.4, w: sw - 0.1, h: 0.34, fontFace: F, fontSize: 11.5, bold: true, color: K.mintText, align: 'center', valign: 'middle', margin: 0, shape: pptx.ShapeType.roundRect, rectRadius: 0.17, fill: { color: K.mintSoft }, line: { type: 'none' } });
    });
    // 안심 포인트
    const py = 5.25;
    s.addShape(pptx.ShapeType.line, { x: MX, y: py - 0.15, w: 8.4, h: 0, line: { color: K.border, width: 0.75 } });
    [['회원가입 없음', '이름·이메일은 리포트를 받을 때만'], ['동의는 따로따로', '개인정보(필수)와 광고 수신(선택) 분리'], ['언제든 수신거부', '메일 하단 링크로 바로 해지']].forEach(([a, b], i) => {
      const x = MX + i * 2.85;
      t(s, a, { x, y: py, w: 2.7, h: 0.35, fontSize: 16, bold: true, color: K.navy });
      t(s, b, { x, y: py + 0.38, w: 2.7, h: 0.55, fontSize: 12.5, color: K.muted, lineSpacingMultiple: 1.2 });
    });
    // QR 패널
    const qx = 9.55, qw = W - MX - qx;
    s.addShape(pptx.ShapeType.roundRect, { x: qx, y: 1.95, w: qw, h: 4.1, ...R({ fill: K.navy, r: 0.22 }) });
    s.addShape(pptx.ShapeType.roundRect, { x: qx + 0.45, y: 2.3, w: qw - 0.9, h: qw - 0.9, ...R({ fill: K.white, r: 0.12 }) });
    s.addImage({ data: qrPng, x: qx + 0.6, y: 2.45, w: qw - 1.2, h: qw - 1.2 });
    t(s, '지금 바로 해 보기', { x: qx, y: 2.3 + qw - 0.9 + 0.2, w: qw, h: 0.35, fontSize: 17, bold: true, color: K.white, align: 'center' });
    t(s, URL_SHORT, { x: qx, y: 2.3 + qw - 0.9 + 0.6, w: qw, h: 0.3, fontSize: 13, color: K.mint, align: 'center' });
    // 면책 고정 박스
    s.addShape(pptx.ShapeType.roundRect, { x: MX, y: 6.3, w: W - 2 * MX, h: 0.62, ...R({ fill: K.noticeBg, r: 0.1 }) });
    t(s, DISCLAIMER, { x: MX + 0.25, y: 6.3, w: W - 2 * MX - 0.5, h: 0.62, fontSize: 12, color: K.noticeText, valign: 'middle' });
    footer(s, 4);
  }

  const out = path.join(ROOT, 'docs/slides/머니코드_안내슬라이드.pptx');
  await pptx.writeFile({ fileName: out });
  console.log('wrote', out);
}
main().catch((e) => { console.error(e); process.exit(1); });
