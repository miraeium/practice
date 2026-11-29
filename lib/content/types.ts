/** 머니코드 콘텐츠 타입 — content/questions.json, content/reports/*.md 의 구조 */

export const AXIS_IDS = ['info', 'basis', 'decide', 'manage', 'risk'] as const;
export type AxisId = (typeof AXIS_IDS)[number];

export const POLES = ['C', 'R', 'D', 'V', 'L', 'H', 'B', 'O', 'G', 'W'] as const;
export type Pole = (typeof POLES)[number];

export type Choice = 'A' | 'B';
export type RiskPole = 'G' | 'W';

export interface AxisDef {
  id: AxisId;
  order: number;
  name: string;
  poles: {
    first: { code: Pole; label: string };
    second: { code: Pole; label: string };
  };
}

export interface Question {
  id: string;
  axis: AxisId;
  reverse: boolean;
  domain: string;
  text: string;
  options: Record<Choice, { label: string; pole: Pole }>;
}

export interface Interstitial {
  afterQuestion: number;
  text: string;
}

export interface QuestionSet {
  version: string;
  updatedAt: string;
  estimatedSeconds: number;
  axes: AxisDef[];
  questions: Question[];
  interstitials: Interstitial[];
}

/** 리포트 한 블록 안의 조각: variant가 있으면 해당 위험반응(G/W) 사용자에게만 보인다 */
export interface Segment {
  variant: RiskPole | null;
  markdown: string;
}

export interface ReportBlock {
  no: number; // 1~9
  title: string; // 예: "지갑 새는 구멍"
  segments: Segment[];
}

export interface ReportDoc {
  code: string; // 기본 4글자, 예: CVHO
  nickname: string;
  catchphrase: string;
  ref: string; // 대응 유형(설명 맥락 전용)
  version: string;
  stats: string[];
  blocks: ReportBlock[];
}

/** 근거 문장: 문항 id → 극 → 문장 */
export type EvidenceMap = Record<string, Partial<Record<Pole, string>>>;

export interface ContentBundle {
  questions: QuestionSet;
  reports: Record<string, ReportDoc>;
  evidence: EvidenceMap;
}
