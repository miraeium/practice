/**
 * 정적 미리보기 빌드: preview/app.ts(실제 채점·리포트 코드 포함)를 한 파일로 묶어 docs/preview/index.html 생성.
 * 실행: npx tsx scripts/build-preview.ts  (먼저 npm run content)
 */
import { build } from 'esbuild';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const result = await build({
  entryPoints: [join(root, 'preview/app.ts')],
  bundle: true,
  format: 'iife',
  target: 'es2020',
  minify: true,
  write: false,
  legalComments: 'none',
});
const js = result.outputFiles[0]?.text ?? '';
const html = readFileSync(join(root, 'preview/template.html'), 'utf8').replace('/*__APP__*/', () => js.replace(/<\/script/gi, '<\\/script'));
mkdirSync(join(root, 'docs/preview'), { recursive: true });
writeFileSync(join(root, 'docs/preview/index.html'), html);
console.log(`preview: docs/preview/index.html (${Math.round(html.length / 1024)}KB)`);
