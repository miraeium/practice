// 공유 카드 1080x1920 명세 검증용 렌더러 (design-system.md §7)
const { chromium } = require('playwright');
const FACES = require('fs').readFileSync(process.env.FACES, 'utf8');
const g = [['C','R',62.5,0],['D','V',87.5,1],['L','H',62.5,1],['B','O',87.5,1],['G','W',62.5,0]].map(([a,b,v,r])=>
 `<div class="g"><span class="${r?'':'w'}">${a}</span><div class="t"><div class="f" style="width:${v}%;${r?'right:0':'left:0'}"></div></div><span class="${r?'w':''}">${b}</span></div>`).join('');
const html = `<html><head><meta charset="utf-8"><style>${FACES}
body{margin:0}.c{position:relative;width:1080px;height:1920px;background:#1C2541;overflow:hidden;font-family:Pretendard;color:#fff;word-break:keep-all}
.o1{position:absolute;right:-200px;top:-50px;width:560px;height:560px;border-radius:50%;background:#5BC0BE}
.o2{position:absolute;left:-180px;bottom:-120px;width:420px;height:420px;border-radius:50%;background:#3A506B;opacity:.5}
.safe{position:absolute;left:0;right:0;border:4px dashed rgba(255,80,80,.7)}.top{top:0;height:250px}.bot{bottom:0;height:340px}
.in{position:absolute;left:96px;right:96px;top:290px}.k{font-size:32px;letter-spacing:.3em;color:#9FB0C4}
.code{font-size:200px;font-weight:800;line-height:1;margin-top:170px;letter-spacing:.02em}.n{font-size:80px;white-space:nowrap;font-weight:700;line-height:1.2;margin-top:24px}
.cp{font-size:44px;color:#D6EFEE;margin-top:20px;line-height:1.4}.gs{margin-top:56px;width:720px}
.g{display:flex;align-items:center;gap:20px;margin:18px 0;font-size:32px;color:#9FB0C4}.g .w{color:#fff;font-weight:800}
.t{position:relative;flex:1;height:16px;border-radius:16px;background:#2B3A57}.f{position:absolute;top:0;height:16px;border-radius:16px;background:#5BC0BE}
.cta{position:absolute;left:96px;bottom:380px;background:#fff;color:#0B132B;font-size:36px;font-weight:700;padding:22px 36px;border-radius:60px}
.lab{position:absolute;right:20px;font-size:26px;color:rgba(255,120,120,.9)}</style></head><body><div class="c">
<div class="o1"></div><div class="o2"></div>
<div class="in"><div class="k">MONEY CODE</div><div class="code">CVHO-G</div><div class="n">단단한 가능성 탐험가</div>
<div class="cp">설렘으로 시작하고,<br>장치로 이어가요</div><div class="gs">${g}</div></div>
<div class="cta">나도 15문항 해보기 →</div>
<div class="safe top"><span class="lab" style="bottom:8px">안전 영역 밖(상단 250px)</span></div><div class="safe bot"><span class="lab" style="top:8px">안전 영역 밖(하단 340px)</span></div>
</div></body></html>`;
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1});
await p.setContent(html);await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:'share-card-spec.png'});await b.close();})();
