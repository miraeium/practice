// 5화면 미리보기 렌더러: FACES=<pretendard @font-face css> node render-screens.js
const { chromium } = require('playwright');
const fs = require('fs');
const T = require('./tokens.json');
const FACES = fs.readFileSync(process.env.FACES, 'utf8');
const vars = m => Object.entries(T[m]).map(([k, v]) => `--${k}:${v}`).join(';');
const gauges = [['C 커뮤니티','리서치 R',62.5,0],['D 실적','비전 V',87.5,1],['L 효율','의미 H',62.5,1],['B 설계','기회 O',87.5,1],['G 단단한','섬세한 W',62.5,0]]
  .map(([a,b,v,right]) => `<div class="g"><div class="gl"><span class="${right?'':'w'}">${a}</span><span class="${right?'w':''}">${b}</span></div><div class="gt"><div class="gf" style="width:${v}%;${right?'right:0':'left:0'}"></div></div><div class="gv">${v>80?'뚜렷함':'살짝'} · ${v}%</div></div>`).join('');
const screens = [
 ['① 랜딩', 'light', `
  <div class="top"><b class="logo">머니코드</b><span class="lnk">머니코드란?</span></div>
  <div class="landhero"><div class="blob"></div><h1>내 돈 습관의<br>코드를 찾아보세요</h1><p>15문항, 약 100초.<br>비난 없이, 실행할 것만.</p></div>
  <button class="pri">진단 시작하기</button><div class="cap c">로그인 없이 바로 시작</div>
  <div class="vals"><div><b>32</b><span>가지 머니코드</span></div><div><b>30일</b><span>액션 체크리스트</span></div><div><b>궁합</b><span>친구와 비교</span></div></div>
  <div class="chips"><span>RDLB-W</span><span>CVHO-G</span><span>RVLB-G</span><span>CDHO-W</span></div>
  <div class="cap c foot">교육·엔터테인먼트 목적이며 투자 권유가 아닙니다 · 개인정보처리방침</div>`],
 ['② 문항', 'light', `
  <div class="qtop"><span class="back">←</span><div class="prog"><div style="width:46%"></div></div><span class="cap">7 / 15</span></div>
  <h2 class="q">연봉이 비슷한 두 회사에서 이직 제안을 받았어요. 더 무게를 두는 쪽은?</h2>
  <div class="opt sel"><span class="k">A</span>5년 뒤 크게 성장할 가능성이 있는 회사</div>
  <div class="opt"><span class="k">B</span>지금 복지와 성과급 지급 실적이 확실한 회사</div>
  <div class="cap c hint">키보드 1 / 2 로 선택 · ← 이전</div>
  <div class="cheer"><b>거의 다 왔어요!</b><br>남은 5문항이면 나만의 머니코드가 완성돼요.<div class="cap">(10번 뒤 응원 문구 예시)</div></div>`],
 ['③ 결과 요약', 'light', `
  <div class="cap c">교육·엔터테인먼트 목적이며 투자 권유가 아닙니다</div>
  <div class="hero"><div class="cap">나의 머니코드</div><div class="code">CVHO<span>-G</span></div><div class="nick">단단한 가능성 탐험가</div><div class="catch">설렘으로 시작하고, 장치로 이어가요</div></div>
  <div class="cap c">MBTI로는 ENFP와 닮은 결이에요 · 공식 검사와 무관</div>
  <div class="card">${gauges}</div>
  <div class="card sm"><b>금융 초능력</b> 시작하는 힘 — 새 저축 습관도 가장 먼저 시작해요.</div>
  <div class="row2"><button class="sec">결과 카드 저장</button><button class="sec">링크 복사</button></div>
  <button class="pri">전체 리포트 이메일로 받기</button>`],
 ['④ 이메일 입력', 'light', `
  <div class="dim"></div>
  <div class="sheet"><div class="handle"></div><h2>전체 리포트를<br>보내드릴게요</h2>
   <label>이름</label><div class="inp">김머니</div>
   <label>이메일</label><div class="inp err">money@exam</div><div class="errt">이메일 형식을 확인해 주세요</div>
   <div class="ck on">☑ <span><b>(필수)</b> 만 14세 이상입니다</span></div>
   <div class="ck on">☑ <span><b>(필수)</b> 개인정보 수집·이용 동의 <u>보기</u></span></div>
   <div class="ck">☐ <span>(선택) 마케팅 정보 수신 동의 <u>보기</u><br><i>동의하지 않아도 리포트를 받을 수 있어요</i></span></div>
   <button class="pri">리포트 받기</button></div>`],
 ['⑤ 리포트 전문 (다크)', 'dark', `
  <div class="sticky"><b>CVHO-G</b> 단단한 가능성 탐험가</div>
  <div class="blk"><h3>② 돈 성격</h3><p>당신에게 돈은 새로운 가능성을 여는 열쇠예요. 무언가를 시작하는 속도는 누구보다 빨라요…</p></div>
  <div class="blk"><h3>③ 5축 분석</h3><p><span class="ev">노트북을 고를 때 지인의 실사용 후기를 가장 믿었어요.</span> 사람들과 이야기하며 아이디어가 커지는 타입이에요.</p></div>
  <div class="blk"><h3>④ 금융 초능력</h3><p>시작하는 힘 · 전염되는 에너지</p></div>
  <details class="blk"><summary><h3>⑤ 지갑 새는 구멍</h3><span>FOMO — 새로운 기회가 보이면…</span><em>펼치기 ▾</em></summary></details>
  <details class="blk"><summary><h3>⑦ 30일 액션</h3><span>흩어진 계좌와 카드 포인트를…</span><em>펼치기 ▾</em></summary></details>
  <div class="disc">본 진단과 리포트는 금융 교육·엔터테인먼트 목적이며, 투자 권유나 특정 금융상품 추천이 아닙니다.</div>`],
];
const css = FACES + `body{margin:0;background:#E6EAEF;font-family:Pretendard,sans-serif}
.wrap{display:flex;gap:22px;padding:28px;align-items:flex-start}.lbl{font-weight:700;font-size:15px;margin-bottom:8px;color:#111}
.ph{position:relative;width:340px;height:720px;overflow:hidden;background:var(--bg);color:var(--text);border-radius:30px;padding:20px;box-sizing:border-box;box-shadow:0 8px 28px rgba(11,19,43,.18);word-break:keep-all}
.cap{font-size:13px;color:var(--text-muted)}.c{text-align:center;margin:6px 0}
h1{font-size:28px;line-height:36px;margin:8px 0}h2{font-size:22px;line-height:30px;margin:10px 0}h3{font-size:16px;margin:0}
.top{display:flex;justify-content:space-between;align-items:center}.logo{font-size:18px}.lnk{font-size:13px;color:var(--accent-strong)}
.landhero{position:relative;background:var(--accent-soft);border-radius:18px;padding:22px 18px;margin:18px 0 14px;overflow:hidden}.landhero p{margin:0;color:var(--text-muted)}
.blob{position:absolute;right:-40px;top:-40px;width:130px;height:130px;border-radius:50%;background:var(--accent)}
.landhero h1,.landhero p{position:relative}
button{font-family:inherit;border:0;border-radius:14px;font-size:16px;font-weight:700;height:52px;width:100%}
.pri{background:var(--primary);color:var(--on-primary);margin-top:8px}.sec{background:var(--surface);color:var(--text);border:1px solid var(--border);height:46px;font-size:14px}
.vals{display:flex;gap:8px;margin:16px 0}.vals div{flex:1;background:var(--surface);border-radius:14px;padding:12px 8px;text-align:center}.vals b{display:block;font-size:20px}.vals span{font-size:13px;color:var(--text-muted)}
.chips{display:flex;gap:6px;overflow:hidden}.chips span{white-space:nowrap;font-size:13px;font-weight:700;padding:6px 10px;border-radius:20px;background:var(--surface-2)}
.foot{position:absolute;bottom:16px;left:20px;right:20px}
.qtop{display:flex;align-items:center;gap:10px}.back{font-size:20px}.prog{flex:1;height:8px;border-radius:8px;background:var(--gauge-track)}.prog div{height:8px;border-radius:8px;background:var(--primary)}
.q{margin:34px 0 26px}.opt{display:flex;gap:12px;align-items:center;min-height:72px;padding:14px 16px;border-radius:16px;background:var(--surface);font-weight:700;font-size:17px;margin-bottom:12px;border:2px solid transparent}
.opt.sel{background:var(--surface-2);border-color:var(--primary)}.k{flex:none;width:30px;height:30px;border-radius:50%;background:var(--bg);display:flex;align-items:center;justify-content:center;font-size:14px;border:1px solid var(--border-strong)}
.hint{margin-top:10px}.cheer{margin-top:40px;background:var(--accent-soft);border-radius:18px;padding:18px;text-align:center;line-height:1.6}
.hero{background:var(--accent-soft);border-radius:18px;padding:14px 16px;margin:6px 0}.code{font-size:40px;font-weight:800;letter-spacing:1px;line-height:48px}.code span{opacity:.7}
.nick{font-size:22px;font-weight:700}.catch{font-size:14px;color:var(--text-muted)}
.card{background:var(--surface);border-radius:16px;padding:10px 14px;margin:8px 0}.sm{font-size:14px;line-height:1.5}
.g{margin:4px 0 6px}.gl{display:flex;justify-content:space-between;font-size:13px;color:var(--text-muted)}.gl .w{color:var(--text);font-weight:800}
.gt{position:relative;height:9px;border-radius:9px;background:var(--gauge-track);margin:3px 0}.gf{position:absolute;top:0;height:9px;border-radius:9px;background:var(--gauge-fill)}.gv{font-size:12px;text-align:right;color:var(--text-muted)}
.row2{display:flex;gap:8px}
.dim{position:absolute;inset:0;background:rgba(11,19,43,.45)}.sheet{position:absolute;left:0;right:0;bottom:0;background:var(--bg);border-radius:24px 24px 0 0;padding:14px 20px 20px}
.handle{width:40px;height:5px;border-radius:5px;background:var(--border);margin:0 auto 6px}label{display:block;font-size:14px;font-weight:700;margin-top:10px}
.inp{height:46px;border:1.5px solid var(--border-strong);border-radius:14px;display:flex;align-items:center;padding:0 14px;margin-top:4px}.inp.err{border-color:var(--danger)}.errt{color:var(--danger);font-size:13px;margin-top:4px}
.ck{display:flex;gap:8px;font-size:14px;margin-top:10px;line-height:1.45}.ck.on{font-weight:500}.ck i{font-style:normal;color:var(--text-muted);font-size:13px}.ck u{color:var(--accent-strong)}
.sticky{margin:-20px -20px 10px;padding:14px 20px;background:var(--surface);font-size:15px}.sticky b{color:var(--accent)}
.blk{background:var(--surface);border-radius:16px;padding:12px 14px;margin-bottom:10px}.blk p{margin:6px 0 0;font-size:14px;line-height:1.6}
.ev{border-left:3px solid var(--accent-strong);padding-left:6px;color:var(--text)}
summary{list-style:none}summary span{display:block;font-size:13px;color:var(--text-muted);margin-top:4px}summary em{font-style:normal;font-size:13px;color:var(--accent-strong)}
.disc{background:var(--notice-bg);color:var(--notice-text);border-radius:16px;padding:12px 14px;font-size:13px;line-height:1.5}`;
(async () => {
  const html = `<html><head><meta charset="utf-8"><style>${css}</style></head><body><div class="wrap">${
    screens.map(([n, m, b]) => `<div><div class="lbl">${n}</div><div class="ph" style="${vars(m)}">${b}</div></div>`).join('')}</div></body></html>`;
  const br = await chromium.launch(); const p = await br.newPage({ viewport: { width: 1900, height: 820 }, deviceScaleFactor: 2 });
  await p.setContent(html); await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: 'screens.png', fullPage: true }); await br.close();
})();
