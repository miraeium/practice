/**
 * 리포트용 최소 마크다운 파서 → 구조화된 노드. 화면(React)과 이메일이 같은 결과를 쓴다.
 * 지원: 문단, **굵게**, *기울임*, 순서 목록(1.), 글머리 목록(-), 체크박스(- [ ]), 표, 출처(>), 근거 문장(⟪…⟫).
 * HTML은 해석하지 않는다(문자열로만 다룸) → XSS 위험 없음.
 */
import { EVIDENCE_CLOSE, EVIDENCE_OPEN } from './content/resolve';

export type Inline = { kind: 'text' | 'bold' | 'italic' | 'evidence'; text: string };
export type MdNode =
  | { type: 'p'; inlines: Inline[] }
  | { type: 'ul'; items: Inline[][] }
  | { type: 'ol'; items: Inline[][] }
  | { type: 'checklist'; items: Inline[][] }
  | { type: 'table'; header: Inline[][]; rows: Inline[][][] }
  | { type: 'source'; inlines: Inline[] };

export function parseInline(src: string): Inline[] {
  const out: Inline[] = [];
  const re = new RegExp(`\\*\\*(.+?)\\*\\*|${EVIDENCE_OPEN}(.+?)${EVIDENCE_CLOSE}|(?<![*\\w])\\*(?!\\s)([^*]+?)\\*(?![*\\w])`, 'g');
  let last = 0;
  for (const m of src.matchAll(re)) {
    const idx = m.index ?? 0;
    if (idx > last) out.push({ kind: 'text', text: src.slice(last, idx) });
    if (m[1] !== undefined) out.push({ kind: 'bold', text: m[1] });
    else if (m[2] !== undefined) out.push({ kind: 'evidence', text: m[2] });
    else if (m[3] !== undefined) out.push({ kind: 'italic', text: m[3] });
    last = idx + m[0].length;
  }
  if (last < src.length) out.push({ kind: 'text', text: src.slice(last) });
  return out;
}

const cells = (line: string) =>
  line
    .trim()
    .replace(/^\||\|$/g, '')
    .split('|')
    .map((c) => parseInline(c.trim()));

export function parseMarkdown(md: string): MdNode[] {
  const nodes: MdNode[] = [];
  const lines = md.split('\n');
  let i = 0;
  const take = (test: (l: string) => boolean, strip: (l: string) => string): Inline[][] => {
    const items: Inline[][] = [];
    while (i < lines.length && test(lines[i] ?? '')) {
      items.push(parseInline(strip(lines[i] ?? '')));
      i++;
    }
    return items;
  };
  while (i < lines.length) {
    const line = (lines[i] ?? '').trim();
    if (!line) {
      i++;
      continue;
    }
    if (line.startsWith('- [ ]')) {
      nodes.push({ type: 'checklist', items: take((l) => l.trim().startsWith('- [ ]'), (l) => l.trim().slice(5).trim()) });
    } else if (line.startsWith('- ')) {
      nodes.push({ type: 'ul', items: take((l) => /^- (?!\[ \])/.test(l.trim()), (l) => l.trim().slice(2)) });
    } else if (/^\d+\. /.test(line)) {
      nodes.push({ type: 'ol', items: take((l) => /^\d+\. /.test(l.trim()), (l) => l.trim().replace(/^\d+\. /, '')) });
    } else if (line.startsWith('|')) {
      const header = cells(line);
      i += 2; // 머리 행 + 구분 행
      const rows: Inline[][][] = [];
      while (i < lines.length && (lines[i] ?? '').trim().startsWith('|')) {
        rows.push(cells(lines[i] ?? ''));
        i++;
      }
      nodes.push({ type: 'table', header, rows });
    } else if (line.startsWith('>')) {
      nodes.push({ type: 'source', inlines: parseInline(line.replace(/^>\s*/, '')) });
      i++;
    } else {
      const buf: string[] = [];
      while (i < lines.length) {
        const l = (lines[i] ?? '').trim();
        if (!l || /^(- |\d+\. |\||>)/.test(l)) break;
        buf.push(l);
        i++;
      }
      nodes.push({ type: 'p', inlines: parseInline(buf.join(' ')) });
    }
  }
  return nodes;
}

export const plainText = (inlines: Inline[]) => inlines.map((x) => x.text).join('');
