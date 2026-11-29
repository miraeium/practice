import 'server-only';
import type { Answers, AxisScores } from '../scoring';

/** 결과 저장소 인터페이스 — 6-3에서 Supabase 구현을 붙인다. 로컬 개발·테스트는 메모리 구현. */
export interface StoredResult {
  publicId: string;
  answers: Answers;
  typeCode: string;
  axisScores: AxisScores;
  questionVersion: string;
  utmSource: string | null;
  /** 이메일 제출(리드 연결) 뒤에만 리포트 전문 공개 (PRD F-22) */
  reportUnlocked: boolean;
  createdAt: string;
}

export interface ResultStore {
  createResult(result: StoredResult): Promise<void>;
  getResult(publicId: string): Promise<StoredResult | null>;
  unlockReport(publicId: string): Promise<void>;
}

const globalForStore = globalThis as unknown as { __moneycodeMemory?: Map<string, StoredResult> };

export const memoryStore: ResultStore = {
  async createResult(result) {
    globalForStore.__moneycodeMemory ??= new Map();
    globalForStore.__moneycodeMemory.set(result.publicId, result);
  },
  async getResult(publicId) {
    return globalForStore.__moneycodeMemory?.get(publicId) ?? null;
  },
  async unlockReport(publicId) {
    const r = globalForStore.__moneycodeMemory?.get(publicId);
    if (r) r.reportUnlocked = true;
  },
};

/** 저장소 선택: 6-3에서 Supabase 환경변수가 있으면 Supabase를 쓰도록 확장 */
export function getStore(): ResultStore {
  if (process.env.NODE_ENV === 'production' && process.env.MONEYCODE_STORE !== 'memory') {
    throw new Error('운영 환경에는 DB 저장소 설정이 필요합니다(6-3)');
  }
  return memoryStore;
}
