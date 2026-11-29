/**
 * 채점 — content/scoring.md 의사코드의 구현. 서버와 테스트가 공용으로 쓰는 순수 함수.
 * 결과는 반드시 서버에서 이 함수로 다시 계산한다(PRD F-04).
 */
import type { AxisId, Choice, Pole, QuestionSet } from './content/types';
import { AXIS_IDS } from './content/types';

export type StrengthLabel = 'clear' | 'slight' | 'balanced';

export interface AxisScore {
  pole: Pole;
  count: number;
  of: number;
  strength: number; // %
  label: StrengthLabel;
}

export type AxisScores = Record<AxisId, AxisScore>;

export interface ScoreResult {
  typeCode: string; // 예: CVHO-G
  baseCode: string; // 예: CVHO
  riskCode: 'G' | 'W';
  axisScores: AxisScores;
}

export type Answers = Record<string, Choice>;

export class InvalidAnswersError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidAnswersError';
  }
}

/** 라플라스 평활화 강도: (k + 0.5) / (n + 1) × 100, 소수 첫째 자리 */
export function strength(k: number, n: number): number {
  return Math.round(((k + 0.5) / (n + 1)) * 1000) / 10;
}

export function labelFor(value: number): StrengthLabel {
  if (value === 50) return 'balanced';
  return value >= 80 ? 'clear' : 'slight';
}

/** 모든 문항에 A/B 응답이 정확히 있는지 확인(부분 응답은 채점하지 않는다) */
export function assertCompleteAnswers(set: QuestionSet, answers: Answers): void {
  const ids = new Set(set.questions.map((q) => q.id));
  const keys = Object.keys(answers);
  if (keys.length !== ids.size) throw new InvalidAnswersError(`응답 수가 ${ids.size}개여야 합니다`);
  for (const key of keys) {
    if (!ids.has(key)) throw new InvalidAnswersError(`알 수 없는 문항: ${key}`);
    const value = answers[key];
    if (value !== 'A' && value !== 'B') throw new InvalidAnswersError(`잘못된 응답 값: ${key}`);
  }
}

export function score(set: QuestionSet, answers: Answers): ScoreResult {
  assertCompleteAnswers(set, answers);
  const axisScores = {} as AxisScores;

  for (const axisId of AXIS_IDS) {
    const axis = set.axes.find((a) => a.id === axisId);
    if (!axis) throw new Error(`축 정의 없음: ${axisId}`);
    const first = axis.poles.first.code;
    const second = axis.poles.second.code;
    const items = set.questions.filter((q) => q.axis === axisId);

    const chosen = items.map((q) => {
      const choice = answers[q.id];
      if (!choice) throw new InvalidAnswersError(`응답 없음: ${q.id}`);
      return { q, pole: q.options[choice].pole };
    });
    const kFirst = chosen.filter((c) => c.pole === first).length;
    const kSecond = chosen.length - kFirst;

    let pole: Pole;
    let k: number;
    let value: number;
    if (kFirst !== kSecond) {
      pole = kFirst > kSecond ? first : second;
      k = Math.max(kFirst, kSecond);
      value = strength(k, items.length);
    } else {
      // 동점 규칙(scoring.md §3): 역채점 문항 응답 → 마지막 역채점 문항 → 첫 번째 극 + 50%
      const reversed = chosen.filter((c) => c.q.reverse);
      const last = reversed[reversed.length - 1];
      pole = last ? last.pole : first;
      k = kFirst;
      value = 50;
    }
    axisScores[axisId] = { pole, count: k, of: items.length, strength: value, label: labelFor(value) };
  }

  const baseCode = (['info', 'basis', 'decide', 'manage'] as const).map((a) => axisScores[a].pole).join('');
  const riskCode = axisScores.risk.pole as 'G' | 'W';
  return { typeCode: `${baseCode}-${riskCode}`, baseCode, riskCode, axisScores };
}
