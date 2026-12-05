import { describe, expect, it } from 'vitest';
import { content, getReport } from '@/lib/content';
import { parseReport, ReportFormatError } from '@/lib/content/parse';
import { pickEvidence, resolveBlocks } from '@/lib/content/resolve';
import { score, type Answers } from '@/lib/scoring';

const set = content.questions;
const ids = set.questions.map((q) => q.id);

function answersFromMask(mask: number): Answers {
  return Object.fromEntries(ids.map((id, i) => [id, mask & (1 << i) ? 'B' : 'A']));
}

describe('콘텐츠 묶음', () => {
  it('리포트 16개, 각 9블록', () => {
    expect(Object.keys(content.reports)).toHaveLength(16);
    for (const doc of Object.values(content.reports)) expect(doc.blocks).toHaveLength(9);
  });

  it('형식이 어긋난 리포트는 빌드 단계에서 거부', () => {
    expect(() => parseReport('X.md', '# no front matter')).toThrow(ReportFormatError);
  });
});

describe('사용자별 리포트 조립', () => {
  it('근거 문장은 사용자가 실제로 고른 문항에서만 나오고, 역채점 문항을 우선한다', () => {
    const answers: Answers = Object.fromEntries(ids.map((id) => [id, 'A']));
    const result = score(set, answers); // CDLB-G
    const ev = pickEvidence(set, content.evidence, answers, result);
    // info 축: C를 고른 문항은 q01·q06(A=C). q11(역채점)은 A=R이라 C가 아님 → 번호 빠른 q01
    expect(ev.info).toBe(content.evidence.q01?.C);
    // manage 축 판정 B: B를 고른 문항 q04·q14 (q09는 역채점, A=O) → q04
    expect(ev.manage).toBe(content.evidence.q04?.B);
  });

  it('무작위 응답 2,000건: 모든 블록이 채워지고 반대 변형·토큰이 남지 않는다', () => {
    for (let i = 0; i < 2000; i++) {
      const mask = (i * 2654435761) % 2 ** ids.length;
      const answers = answersFromMask(mask);
      const result = score(set, answers);
      const doc = getReport(result.baseCode);
      const blocks = resolveBlocks(doc, result.riskCode, pickEvidence(set, content.evidence, answers, result));
      const text = blocks.map((b) => b.markdown).join('\n');
      expect(text).not.toMatch(/\{\{|<!--/);
      expect(blocks.every((b) => b.markdown.length > 0)).toBe(true);
      const actions = blocks[6]?.markdown.match(/- \[ \]/g) ?? [];
      expect(actions).toHaveLength(3);
    }
  });
});

describe('마크다운 기울임', () => {
  it('*제목*은 기울임으로, **굵게**와 섞여도 별표가 남지 않는다', async () => {
    const { parseInline } = await import('@/lib/markdown');
    const r = parseInline('출처: Tversky (1992). *Journal of Risk*, 5(4); **굵게** 2 * 3 = 6');
    expect(r.find((x) => x.kind === 'italic')?.text).toBe('Journal of Risk');
    expect(r.find((x) => x.kind === 'bold')?.text).toBe('굵게');
    expect(r.map((x) => x.text).join('')).toContain('2 * 3 = 6');
  });
  it('모든 리포트 출처 줄에 별표가 남지 않는다', async () => {
    const { parseMarkdown, plainText } = await import('@/lib/markdown');
    for (const doc of Object.values(content.reports)) {
      for (const b of doc.blocks) {
        for (const seg of b.segments) {
          for (const n of parseMarkdown(seg.markdown)) {
            if (n.type === 'source' || n.type === 'p') expect(plainText(n.inlines)).not.toMatch(/\*/);
          }
        }
      }
    }
  });
});
