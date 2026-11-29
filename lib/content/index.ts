/** 빌드된 콘텐츠 묶음 (npm run content 로 생성) */
import bundle from './generated/content.json';
import type { ContentBundle } from './types';

export const content = bundle as ContentBundle;
export const questionSet = content.questions;

export function getReport(baseCode: string) {
  const doc = content.reports[baseCode];
  if (!doc) throw new Error(`리포트 없음: ${baseCode}`);
  return doc;
}
