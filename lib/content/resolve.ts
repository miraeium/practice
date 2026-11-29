/**
 * 사용자별 리포트 조립: G/W 변형 고르기 + {{evidence.*}} 자리에 실제로 고른 문항의 근거 문장 넣기.
 * 규칙: content/reports/_evidence.json "_rule" (D-13)
 */
import type { Answers, ScoreResult } from '../scoring';
import type { AxisId, EvidenceMap, QuestionSet, ReportBlock, ReportDoc } from './types';
import { AXIS_IDS } from './types';

/** 근거 문장 표시: 화면·이메일이 이 표식을 '내 선택에서 나온 문장' 스타일로 바꾼다 */
export const EVIDENCE_OPEN = '⟪';
export const EVIDENCE_CLOSE = '⟫';

export interface ResolvedBlock {
  no: number;
  title: string;
  markdown: string;
}

/** 축마다 근거 문장 1개: 판정된 극을 고른 문항 중 역채점 문항 우선, 없으면 문항 번호가 빠른 것 */
export function pickEvidence(
  set: QuestionSet,
  evidence: EvidenceMap,
  answers: Answers,
  result: ScoreResult,
): Record<AxisId, string> {
  const picked = {} as Record<AxisId, string>;
  for (const axisId of AXIS_IDS) {
    const pole = result.axisScores[axisId].pole;
    const matching = set.questions
      .filter((q) => q.axis === axisId)
      .filter((q) => {
        const choice = answers[q.id];
        return choice !== undefined && q.options[choice].pole === pole;
      })
      .sort((a, b) => Number(b.reverse) - Number(a.reverse) || a.id.localeCompare(b.id));
    const q = matching[0];
    const sentence = q ? evidence[q.id]?.[pole] : undefined;
    if (!sentence) throw new Error(`근거 문장을 찾을 수 없음: ${axisId}/${pole}`);
    picked[axisId] = sentence;
  }
  return picked;
}

function fillTokens(markdown: string, evidence: Record<AxisId, string>): string {
  return markdown.replace(/\{\{evidence\.(\w+)\}\}/g, (_, axis: string) => {
    const sentence = evidence[axis as AxisId];
    if (!sentence) throw new Error(`알 수 없는 근거 토큰: ${axis}`);
    return `${EVIDENCE_OPEN}${sentence}${EVIDENCE_CLOSE}`;
  });
}

export function resolveBlocks(
  doc: ReportDoc,
  risk: 'G' | 'W',
  evidence: Record<AxisId, string>,
): ResolvedBlock[] {
  return doc.blocks.map((block: ReportBlock) => ({
    no: block.no,
    title: block.title,
    markdown: fillTokens(
      block.segments
        .filter((s) => s.variant === null || s.variant === risk)
        .map((s) => s.markdown)
        .join('\n'),
      evidence,
    ),
  }));
}
