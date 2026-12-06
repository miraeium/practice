/**
 * 머니ID 미리보기(정적 한 페이지) — 실제 앱과 같은 채점·리포트 조립·마크다운 코드를 그대로 묶는다.
 * 저장·이메일 없음. 빌드: npx tsx scripts/build-preview.ts → docs/preview/index.html
 */
import bundle from '../lib/content/generated/content.json';
import type { Choice, ContentBundle, Pole } from '../lib/content/types';
import { pickEvidence, resolveBlocks } from '../lib/content/resolve';
import { parseMarkdown, type Inline, type MdNode } from '../lib/markdown';
import { score, type Answers, type ScoreResult } from '../lib/scoring';
import { DISCLAIMER_FULL, DISCLAIMER_SHORT, PORTFOLIO_BOTTOM, PORTFOLIO_TOP, TRADEMARK_NOTE } from '../lib/copy';

const content = bundle as ContentBundle;
const set = content.questions;
const app = document.getElementById('app') as HTMLElement;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const LABEL = { clear: '뚜렷함', slight: '살짝', balanced: '양쪽이 비슷해요' } as const;

let answers: Answers = {};
let index = 0;
let dir: 'next' | 'prev' = 'next';
let busy = false;

function inl(items: Inline[]) {
  return items
    .map((x) => (x.kind === 'bold' ? `<b>${esc(x.text)}</b>` : x.kind === 'italic' ? `<i>${esc(x.text)}</i>` : x.kind === 'evidence' ? `<span class="ev">${esc(x.text)}</span>` : esc(x.text)))
    .join('');
}
function md(src: string, checklistKey?: string) {
  return parseMarkdown(src)
    .map((n: MdNode, ni) => {
      if (n.type === 'p') return `<p>${inl(n.inlines)}</p>`;
      if (n.type === 'ul') return `<ul>${n.items.map((i) => `<li>${inl(i)}</li>`).join('')}</ul>`;
      if (n.type === 'ol') return `<ol>${n.items.map((i) => `<li>${inl(i)}</li>`).join('')}</ol>`;
      if (n.type === 'source') return `<p class="src">${inl(n.inlines)}</p>`;
      if (n.type === 'checklist')
        return `<ul class="chk">${n.items
          .map((i, k) => `<li><label><input type="checkbox" data-ck="${checklistKey ?? ''}:${ni}:${k}"> <span>${inl(i)}</span></label></li>`)
          .join('')}</ul>`;
      return `<div class="scroll"><table><thead><tr>${n.header.map((h) => `<th>${inl(h)}</th>`).join('')}</tr></thead><tbody>${n.rows
        .map((r) => `<tr>${r.map((c) => `<td>${inl(c)}</td>`).join('')}</tr>`)
        .join('')}</tbody></table></div>`;
    })
    .join('');
}

function landing() {
  const codes = Object.values(content.reports)
    .sort((a, b) => a.code.localeCompare(b.code))
    .flatMap((r) => (['G', 'W'] as const).map((k) => `<option value="${r.code}-${k}">${r.code}-${k} · ${k === 'G' ? '단단한' : '섬세한'} ${esc(r.nickname)}</option>`))
    .join('');
  app.innerHTML = `
  <p class="notice">미리보기 버전 · 응답은 저장되지 않고 이메일은 보내지 않아요</p>
  <section class="hero land"><div class="blob"></div><h1>나는 돈을 어떻게<br>관리하는 사람일까?</h1><p>15문항, 약 100초.<br>나의 강점과 이번 달 해볼 일을 알려드려요.</p></section>
  <button class="pri" id="start">진단 시작하기</button>
  <ul class="vals"><li><b>32</b><span>가지 머니ID</span></li><li><b>30일</b><span>액션 체크리스트</span></li><li><b>2가지</b><span>나와 맞는 유형 안내</span></li></ul>
  <section class="card"><h2>검토용: 32유형 리포트 바로 보기</h2>
   <p class="muted">진단 없이 원하는 유형의 결과 화면을 열어요(모든 축 ‘뚜렷함’ 기준).</p>
   <select id="pick" aria-label="유형 선택">${codes}</select><button class="sec" id="open">이 유형 보기</button></section>
  <p class="foot">${DISCLAIMER_SHORT}</p>`;
  document.getElementById('start')!.onclick = () => {
    answers = {};
    index = 0;
    dir = 'next';
    quiz();
  };
  document.getElementById('open')!.onclick = () => {
    const code = (document.getElementById('pick') as HTMLSelectElement).value;
    const poles = new Set<Pole>([...code.replace('-', '')] as Pole[]);
    const a: Answers = {};
    for (const q of set.questions) a[q.id] = poles.has(q.options.A.pole) ? 'A' : 'B';
    answers = a;
    result(true);
  };
  window.scrollTo(0, 0);
}

function quiz() {
  const q = set.questions[index]!;
  const pct = Math.round((index / set.questions.length) * 100);
  app.innerHTML = `
  <div class="qtop"><button class="back" id="back" ${index === 0 ? 'disabled' : ''} aria-label="이전 문항">←</button>
   <div class="prog" aria-hidden="true"><i style="width:${pct}%"></i></div><span class="num" aria-live="polite">${index + 1} / ${set.questions.length}</span></div>
  <div class="slide ${dir}"><h1 id="qh" tabindex="-1">${esc(q.text)}</h1>
   <div role="radiogroup" aria-labelledby="qh">${(['A', 'B'] as const)
     .map((k) => `<button class="opt ${answers[q.id] === k ? 'sel' : ''}" role="radio" aria-checked="${answers[q.id] === k}" data-k="${k}"><span class="k">${k}</span>${esc(q.options[k].label)}</button>`)
     .join('')}</div></div>`;
  (document.getElementById('qh') as HTMLElement).focus({ preventScroll: true });
  document.getElementById('back')!.onclick = () => {
    if (index > 0 && !busy) {
      dir = 'prev';
      index--;
      quiz();
    }
  };
  app.querySelectorAll<HTMLButtonElement>('.opt').forEach((b) => (b.onclick = () => choose(b.dataset.k as Choice)));
}

function choose(k: Choice) {
  if (busy) return;
  const q = set.questions[index]!;
  answers[q.id] = k;
  app.querySelectorAll('.opt').forEach((b) => b.classList.toggle('sel', (b as HTMLElement).dataset.k === k));
  busy = true;
  setTimeout(() => {
    busy = false;
    const done = index + 1;
    if (done >= set.questions.length) return analyzing();
    dir = 'next';
    const cheer = set.interstitials.find((c) => c.afterQuestion === done);
    index = done;
    if (cheer) {
      app.innerHTML = `<button class="cheer" id="cheer"><b>${esc(cheer.text)}</b><span>탭하면 바로 넘어가요</span></button>`;
      const go = () => {
        clearTimeout(t);
        quiz();
      };
      const t = setTimeout(go, 1200);
      document.getElementById('cheer')!.onclick = go;
    } else quiz();
  }, 180);
}

function analyzing() {
  app.innerHTML = `<section class="anal" role="status"><div>${'?????'
    .split('')
    .map((c, i) => `<span style="animation-delay:${i * 120}ms">${c}</span>`)
    .join('')}</div><p>머니ID를 분석하고 있어요</p></section>`;
  setTimeout(() => result(false), 1100);
}

function view(r: ScoreResult) {
  const doc = content.reports[r.baseCode]!;
  const ev = pickEvidence(set, content.evidence, answers, r);
  return { doc, blocks: resolveBlocks(doc, r.riskCode, ev), nick: `${r.riskCode === 'G' ? '단단한' : '섬세한'} ${doc.nickname}` };
}

function result(fromPicker: boolean) {
  const r = score(set, answers);
  const { doc, blocks, nick } = view(r);
  const power = blocks[3]!.markdown.split('\n').find((l) => /^\d\. /.test(l)) ?? '';
  const action = blocks[6]!.markdown.split('\n').find((l) => l.startsWith('- [ ]')) ?? '';
  const axes = [...set.axes].sort((a, b) => a.order - b.order);
  app.innerHTML = `
  <p class="notice">${DISCLAIMER_SHORT}</p>
  <section class="hero pop"><p class="muted">나의 머니ID</p><p class="code">${r.baseCode}<span>-${r.riskCode}</span></p><h1>${esc(nick)}</h1><p class="muted">${esc(doc.catchphrase)}</p></section>
  <p class="ref">MBTI로는 ${esc(doc.ref)}-${r.riskCode === 'G' ? 'A' : 'T'}와 닮은 결이에요 · 공식 검사와 무관</p>
  <section class="card">${axes
    .map((a, i) => {
      const s = r.axisScores[a.id];
      const left = s.pole === a.poles.first.code;
      return `<div class="g"><div class="gl"><span class="${left ? 'w' : ''}">${a.poles.first.code} ${esc(a.poles.first.label)}</span><span class="${left ? '' : 'w'}">${esc(a.poles.second.label)} ${a.poles.second.code}</span></div>
      <div class="gt" role="meter" aria-valuenow="${s.strength}" aria-valuemin="0" aria-valuemax="100" aria-label="${esc(a.name)}"><i style="width:${s.strength}%;${left ? 'left' : 'right'}:0;animation-delay:${i * 80}ms"></i></div>
      <p class="gv">${LABEL[s.label]} · ${s.strength}%</p></div>`;
    })
    .join('')}</section>
  <section class="card"><h2>나의 강점</h2>${md(power.replace(/^\d\. /, ''))}<h2>이번 달 해볼 일</h2>${md(action.replace('- [ ]', '').trim())}</section>
  <button class="pri" id="full">전체 리포트 보기</button>
  <p class="muted c">실제 서비스에서는 이 단계에서 이름·이메일·동의를 받고 리포트를 메일로도 보내요.</p>
  <div class="two"><button class="sec" id="copy">결과 문구 복사</button><button class="sec" id="again">${fromPicker ? '처음으로' : '다시 진단하기'}</button></div>
  <aside class="disc">${DISCLAIMER_FULL}</aside>`;
  window.scrollTo(0, 0);
  document.getElementById('full')!.onclick = () => full(r);
  document.getElementById('again')!.onclick = () => (fromPicker ? landing() : ((answers = {}), (index = 0), quiz()));
  document.getElementById('copy')!.onclick = async (e) => {
    try {
      await navigator.clipboard.writeText(`내 머니ID는 ${r.typeCode} ${nick}! ${doc.catchphrase}`);
      (e.target as HTMLElement).textContent = '복사했어요';
    } catch {
      (e.target as HTMLElement).textContent = '복사할 수 없어요';
    }
  };
}

function full(r: ScoreResult) {
  const { blocks, nick } = view(r);
  const circ = '①②③④⑤⑥⑦⑧⑨';
  app.innerHTML = `
  <div class="sticky"><b>${r.typeCode}</b> ${esc(nick)}</div>
  <p class="notice">${DISCLAIMER_SHORT}</p>
  ${blocks
    .map((b) => {
      const title = `<h2>${circ.charAt(b.no - 1)} ${esc(b.title)}</h2>`;
      let body = md(b.markdown, `${r.typeCode}`);
      if (b.no === 6) body = `<p class="muted">${PORTFOLIO_TOP}</p>${body}<p class="src">${PORTFOLIO_BOTTOM}</p>`;
      if (b.no <= 4) return `<section class="card">${title}${body}</section>`;
      const first = b.markdown.split('\n').find((l) => l.trim() && !l.startsWith('|')) ?? '';
      return `<details class="card"><summary>${title}<span class="peek">${esc(first.replace(/[*⟪⟫]|^\d\. |^- (\[ \] )?/g, ''))}</span><span class="more">펼치기 ▾</span></summary>${body}</details>`;
    })
    .join('')}
  <aside class="disc">${DISCLAIMER_FULL}</aside>
  <section class="card"><h2>머니ID와 MBTI</h2><p class="muted">${TRADEMARK_NOTE}</p></section>
  <div class="two"><button class="sec" id="sum">요약으로</button><button class="sec" id="home">처음으로</button></div>`;
  window.scrollTo(0, 0);
  document.getElementById('sum')!.onclick = () => result(false);
  document.getElementById('home')!.onclick = landing;
  app.querySelectorAll<HTMLInputElement>('input[data-ck]').forEach((c) => {
    try {
      c.checked = localStorage.getItem(`mc:${c.dataset.ck}`) === '1';
    } catch {
      /* 저장 불가 */
    }
    c.onchange = () => {
      try {
        localStorage.setItem(`mc:${c.dataset.ck}`, c.checked ? '1' : '0');
      } catch {
        /* 저장 불가 */
      }
    };
  });
}

document.addEventListener('keydown', (e) => {
  if (!document.querySelector('.opt')) return;
  if (e.key === '1') choose('A');
  else if (e.key === '2') choose('B');
});
landing();
