/**
 * 리포트 마크다운 파서 — content/reports/_spec.md 규격을 코드로 강제한다.
 * 빌드 스크립트(scripts/build-content.ts)와 테스트가 함께 쓰는 순수 함수.
 */
import type { ReportBlock, ReportDoc, RiskPole, Segment } from './types';

const CIRCLED = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨'] as const;
const VARIANT_OPEN = /^<!-- variant:([GW]) -->$/;
const VARIANT_CLOSE = /^<!-- \/variant -->$/;

export class ReportFormatError extends Error {
  constructor(file: string, message: string) {
    super(`[${file}] ${message}`);
    this.name = 'ReportFormatError';
  }
}

function parseFrontMatter(file: string, raw: string): { meta: Record<string, string>; body: string } {
  const match = /^---\n([\s\S]*?)\n---\n/.exec(raw);
  if (!match || match[1] === undefined) throw new ReportFormatError(file, '앞머리(---)가 없습니다');
  const meta: Record<string, string> = {};
  for (const line of match[1].split('\n')) {
    const idx = line.indexOf(':');
    if (idx <= 0) continue;
    meta[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
  }
  return { meta, body: raw.slice(match[0].length) };
}

function requireMeta(file: string, meta: Record<string, string>, key: string): string {
  const value = meta[key];
  if (!value) throw new ReportFormatError(file, `앞머리에 ${key}가 없습니다`);
  return value;
}

function parseStats(value: string): string[] {
  return value
    .replace(/^\[|\]$/g, '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function parseBlockBody(file: string, lines: string[]): Segment[] {
  const segments: Segment[] = [];
  let current: RiskPole | null = null;
  let buffer: string[] = [];
  const flush = () => {
    const markdown = buffer.join('\n').trim();
    if (markdown) segments.push({ variant: current, markdown });
    buffer = [];
  };
  for (const line of lines) {
    const open = VARIANT_OPEN.exec(line.trim());
    if (open) {
      if (current) throw new ReportFormatError(file, '변형 블록이 닫히지 않은 채 다시 열렸습니다');
      flush();
      current = open[1] as RiskPole;
      continue;
    }
    if (VARIANT_CLOSE.test(line.trim())) {
      if (!current) throw new ReportFormatError(file, '열리지 않은 변형 블록을 닫았습니다');
      flush();
      current = null;
      continue;
    }
    buffer.push(line);
  }
  if (current) throw new ReportFormatError(file, '변형 블록이 닫히지 않았습니다');
  flush();
  return segments;
}

export function parseReport(file: string, raw: string): ReportDoc {
  const { meta, body } = parseFrontMatter(file, raw.replace(/\r\n/g, '\n'));
  const code = requireMeta(file, meta, 'code');
  if (!/^[CR][DV][LH][BO]$/.test(code)) throw new ReportFormatError(file, `잘못된 코드: ${code}`);

  const parts = body.split(/^## /m).slice(1);
  const blocks: ReportBlock[] = parts.map((part) => {
    const [heading = '', ...rest] = part.split('\n');
    const no = CIRCLED.indexOf(heading.charAt(0) as (typeof CIRCLED)[number]) + 1;
    if (no === 0) throw new ReportFormatError(file, `블록 번호가 없는 제목: ${heading}`);
    return { no, title: heading.slice(1).trim(), segments: parseBlockBody(file, rest) };
  });

  if (blocks.length !== 9 || blocks.some((b, i) => b.no !== i + 1)) {
    throw new ReportFormatError(file, '9개 블록(①~⑨)이 순서대로 있어야 합니다');
  }
  for (const v of ['G', 'W'] as const) {
    const count = blocks.reduce((n, b) => n + b.segments.filter((s) => s.variant === v).length, 0);
    if (count !== 3) throw new ReportFormatError(file, `${v} 변형이 3곳이어야 합니다(현재 ${count})`);
  }

  return {
    code,
    nickname: requireMeta(file, meta, 'nickname'),
    catchphrase: requireMeta(file, meta, 'catchphrase'),
    ref: requireMeta(file, meta, 'ref'),
    version: requireMeta(file, meta, 'version'),
    stats: parseStats(requireMeta(file, meta, 'stats')),
    blocks,
  };
}
