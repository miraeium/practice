import 'server-only';
import { content, getReport, questionSet } from '../content';
import { pickEvidence, resolveBlocks, type ResolvedBlock } from '../content/resolve';
import type { AxisDef } from '../content/types';
import type { AxisScores } from '../scoring';
import type { StoredResult } from './store';

/** 대응 유형 표기(D-07): 기본 4글자 + 위험반응 → 16Personalities식 A/T 대응 */
export function mbtiRef(ref: string, risk: 'G' | 'W') {
  return `${ref}-${risk === 'G' ? 'A' : 'T'}`;
}

export interface ResultView {
  publicId: string;
  typeCode: string;
  baseCode: string;
  risk: 'G' | 'W';
  nickname: string; // "단단한 가능성 탐험가"
  baseNickname: string;
  catchphrase: string;
  ref: string;
  axes: AxisDef[];
  axisScores: AxisScores;
  blocks: ResolvedBlock[];
  reportUnlocked: boolean;
}

export function buildResultView(stored: StoredResult): ResultView {
  const [baseCode = '', riskRaw] = stored.typeCode.split('-');
  const risk = riskRaw === 'W' ? 'W' : 'G';
  const doc = getReport(baseCode);
  const result = { typeCode: stored.typeCode, baseCode, riskCode: risk, axisScores: stored.axisScores } as const;
  const evidence = pickEvidence(questionSet, content.evidence, stored.answers, result);
  return {
    publicId: stored.publicId,
    typeCode: stored.typeCode,
    baseCode,
    risk,
    nickname: `${risk === 'G' ? '단단한' : '섬세한'} ${doc.nickname}`,
    baseNickname: doc.nickname,
    catchphrase: doc.catchphrase,
    ref: mbtiRef(doc.ref, risk),
    axes: [...questionSet.axes].sort((a, b) => a.order - b.order),
    axisScores: stored.axisScores,
    blocks: resolveBlocks(doc, risk, evidence),
    reportUnlocked: stored.reportUnlocked,
  };
}
