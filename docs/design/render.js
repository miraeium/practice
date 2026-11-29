const { chromium } = require('playwright');
const C = require('./concepts.json');
const axes = [['C','커뮤니티','R','리서치',62.5,'C'],['D','실적','V','비전',87.5,'V'],['L','효율','H','의미',62.5,'H'],['B','설계','O','기회',87.5,'O'],['G','단단한','W','섬세한',62.5,'G']];
function phone(t, mode){
  const g = axes.map(([a,an,b,bn,s,win])=>{
    const left = win===a; const w = s; 
    return `<div class="ax"><div class="axl"><span class="${left?'on':''}">${a} ${an}</span><span class="${!left?'on':''}">${bn} ${b}</span></div>
      <div class="bar"><div class="fill" style="width:${w}%;${left?'left:0':'right:0'}"></div><div class="mid"></div></div>
      <div class="lab">${s>80?'뚜렷함':'살짝'} · ${s}%</div></div>`}).join('');
  return `<div class="phone" style="--bg:${t.bg};--surface:${t.surface};--text:${t.text};--muted:${t.muted};--primary:${t.primary};--on:${t.onPrimary};--accent:${t.accent};--soft:${t.soft};--brand:${t.brand}">
   <div class="modetag">${mode}</div>
   <div class="hero"><div class="kicker">나의 머니코드</div><div class="code">CVHO<span>-G</span></div>
     <div class="nick">단단한 가능성 탐험가</div><div class="catch">설렘으로 시작하고, 장치로 이어가요</div></div>
   <div class="card">${g}</div>
   <div class="card small"><b>금융 초능력</b><br>시작하는 힘 — 새 저축 습관도 가장 먼저, 가장 가볍게 시작해요.</div>
   <button>전체 리포트 이메일로 받기</button>
   <div class="disc">교육·엔터테인먼트 목적이며 투자 권유가 아닙니다.</div></div>`;
}
function share(t){
  return `<div class="share" style="--bg:${t.brand};--accent:${t.accent};--soft:${t.soft}">
    <div class="s1">MONEY CODE</div><div class="s2">CVHO-G</div><div class="s3">단단한<br>가능성 탐험가</div>
    <div class="s4">설렘으로 시작하고,<br>장치로 이어가요</div><div class="s5">나도 15문항 해보기 →</div></div>`;
}
const FACES = require('fs').readFileSync(process.env.FACES,'utf8');
const css = FACES + `body{margin:0;font-family:'Pretendard',sans-serif;background:#E9ECF1}
.row{display:flex;gap:28px;align-items:flex-start;padding:28px 36px;border-bottom:1px solid #cfd5de}
.meta{width:230px}.meta h2{margin:0 0 6px;font-size:24px;color:#111}.meta .src{font-size:12px;color:#555;word-break:break-all}
.sw{display:flex;margin:14px 0}.sw div{flex:1;height:64px;display:flex;align-items:flex-end;justify-content:center;font-size:11px;padding-bottom:4px;color:#fff;text-shadow:0 0 3px #000}
.note{font-size:13px;color:#333;line-height:1.5}
.phone{position:relative;width:330px;background:var(--bg);color:var(--text);border-radius:28px;padding:22px 18px 16px;box-shadow:0 6px 24px rgba(0,0,0,.15)}
.modetag{position:absolute;top:10px;right:16px;font-size:11px;color:var(--muted)}
.hero{background:var(--soft);border-radius:18px;padding:16px;margin-bottom:12px;color:var(--text)}
.kicker{font-size:12px;opacity:.85}.code{font-size:40px;font-weight:800;letter-spacing:1px;color:var(--text)}.code span{color:var(--text);opacity:.7}
.nick{font-size:19px;font-weight:700}.catch{font-size:13px;opacity:.85;margin-top:2px}
.card{background:var(--surface);border-radius:16px;padding:12px 14px;margin-bottom:10px}.small{font-size:13px;line-height:1.5}
.ax{margin:6px 0 10px}.axl{display:flex;justify-content:space-between;font-size:12px;color:var(--muted)}.axl .on{color:var(--text);font-weight:700}
.bar{position:relative;height:9px;border-radius:9px;background:color-mix(in srgb,var(--muted) 22%,transparent);margin:4px 0}
.fill{position:absolute;top:0;height:9px;border-radius:9px;background:var(--primary)}.mid{position:absolute;left:50%;top:-2px;width:2px;height:13px;background:var(--muted);opacity:.5}
.lab{font-size:11px;color:var(--muted);text-align:right}
button{width:100%;height:50px;border:0;border-radius:14px;background:var(--primary);color:var(--on);font-size:16px;font-weight:700;margin-top:4px}
.disc{font-size:11px;color:var(--muted);text-align:center;margin-top:8px}
.share{width:200px;height:356px;border-radius:18px;background:var(--bg);color:#fff;padding:22px 18px;box-sizing:border-box;position:relative;overflow:hidden}
.share:before{content:'';position:absolute;right:-50px;top:-50px;width:160px;height:160px;border-radius:50%;background:var(--accent);opacity:.9}
.share:after{content:'';position:absolute;left:-45px;bottom:-45px;width:110px;height:110px;border-radius:50%;background:var(--soft);opacity:.35}
.s1{font-size:11px;letter-spacing:3px;position:relative}.s2{font-size:38px;font-weight:800;margin-top:70px;position:relative}.s3{font-size:19px;font-weight:700;position:relative}
.s4{font-size:12px;margin-top:10px;opacity:.9;position:relative}.s5{position:absolute;bottom:18px;left:18px;font-size:12px;font-weight:700;background:#fff;color:#111;padding:6px 10px;border-radius:20px}
.cap{font-size:12px;color:#444;margin-top:6px;text-align:center}`;
const notes = {A:'은행권처럼 신뢰감이 가장 강함. 차분하고 정돈된 인상. 재미 요소는 하늘색 장식으로 보완.',
 B:'다크 네이비 + 민트의 핀테크 정석. 다크모드가 특히 세련됨. 성장·자산의 느낌.',
 C:'인디고 + 코랄·옐로의 높은 채도. 공유 카드 주목도가 가장 높음. 신뢰감은 A·B보다 약간 낮음.'};
(async()=>{
  const rows = Object.entries(C).map(([k,c])=>`<div class="row"><div class="meta"><h2>${k}안 · ${c.name}</h2>
    <div class="sw">${c.palette.map(h=>`<div style="background:#${h}">#${h}</div>`).join('')}</div>
    <div class="src">Color Hunt: ${c.source}</div><p class="note">${notes[k]}</p></div>
    <div>${phone(c.light,'라이트')}</div><div>${phone(c.dark,'다크')}</div><div>${share(c.light)}<div class="cap">공유 카드(9:16 축소)</div></div></div>`).join('');
  const html = `<html><head><meta charset="utf-8"><style>${css}</style></head><body>${rows}</body></html>`;
  require('fs').writeFileSync('color-concepts.html', html.replace(FACES,''));
  await new Promise(r=>setTimeout(r,10));
  const b = await chromium.launch(); const p = await b.newPage({viewport:{width:1260,height:800},deviceScaleFactor:2});
  await p.setContent(html); await p.evaluate(()=>document.fonts.ready); await p.screenshot({path:'color-concepts.png',fullPage:true}); await b.close();
})();
