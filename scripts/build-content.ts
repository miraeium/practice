/**
 * 콘텐츠 빌드: content/ 원본을 검증하고 lib/content/generated/content.json 으로 묶는다.
 * 형식이 어긋나면 종료 코드 1로 빌드를 멈춘다.
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseReport } from '../lib/content/parse';
import { questionSetSchema, evidenceSchema } from '../lib/content/schema';
import type { ContentBundle, ReportDoc } from '../lib/content/types';

const root = join(import.meta.dirname, '..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');

const questions = questionSetSchema.parse(JSON.parse(read('content/questions.json')));
const evidence = evidenceSchema.parse(JSON.parse(read('content/reports/_evidence.json')));

const reports: Record<string, ReportDoc> = {};
for (const file of readdirSync(join(root, 'content/reports')).filter((f) => /^[A-Z]{4}\.md$/.test(f))) {
  const doc = parseReport(file, read(`content/reports/${file}`));
  reports[doc.code] = doc;
}
if (Object.keys(reports).length !== 16) {
  throw new Error(`리포트가 16개여야 합니다(현재 ${Object.keys(reports).length})`);
}

const bundle: ContentBundle = { questions, reports, evidence };
mkdirSync(join(root, 'lib/content/generated'), { recursive: true });
writeFileSync(join(root, 'lib/content/generated/content.json'), JSON.stringify(bundle));
console.log(`content: 문항 ${questions.questions.length}개, 리포트 ${Object.keys(reports).length}개 OK`);
