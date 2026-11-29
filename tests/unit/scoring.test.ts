import { describe, expect, it } from 'vitest';
import { content } from '@/lib/content';
import { InvalidAnswersError, score, strength, type Answers } from '@/lib/scoring';

const set = content.questions;
const ids = set.questions.map((q) => q.id);
const allOf = (choice: 'A' | 'B'): Answers => Object.fromEntries(ids.map((id) => [id, choice]));

describe('강도 산식 (scoring.md §4)', () => {
  it('3:0은 87.5%, 2:1은 62.5%', () => {
    expect(strength(3, 3)).toBe(87.5);
    expect(strength(2, 3)).toBe(62.5);
  });
});

describe('채점', () => {
  it('모두 A를 고르면 역채점 때문에 모든 축이 살짝(62.5%)으로 나온다', () => {
    const r = score(set, allOf('A'));
    expect(r.typeCode).toBe('CDLB-G');
    for (const axis of Object.values(r.axisScores)) {
      expect(axis.strength).toBe(62.5);
      expect(axis.label).toBe('slight');
    }
  });

  it('모두 B면 반대 극', () => {
    expect(score(set, allOf('B')).typeCode).toBe('RVHO-W');
  });

  it('응답 32,768개 조합 전수: 32유형이 1,024번씩 고르게 나온다', () => {
    const counts = new Map<string, number>();
    for (let mask = 0; mask < 2 ** ids.length; mask++) {
      const answers: Answers = {};
      ids.forEach((id, i) => {
        answers[id] = mask & (1 << i) ? 'B' : 'A';
      });
      const { typeCode } = score(set, answers);
      counts.set(typeCode, (counts.get(typeCode) ?? 0) + 1);
    }
    expect(counts.size).toBe(32);
    for (const n of counts.values()) expect(n).toBe(1024);
    for (const code of counts.keys()) expect(code).toMatch(/^[CR][DV][LH][BO]-[GW]$/);
  });

  it('부분 응답·잘못된 값·알 수 없는 문항은 거부', () => {
    const partial = allOf('A');
    delete partial.q15;
    expect(() => score(set, partial)).toThrow(InvalidAnswersError);
    expect(() => score(set, { ...allOf('A'), q01: 'C' as unknown as 'A' })).toThrow(InvalidAnswersError);
    const extra = { ...allOf('A') };
    delete extra.q15;
    expect(() => score(set, { ...extra, q99: 'A' })).toThrow(InvalidAnswersError);
  });
});
