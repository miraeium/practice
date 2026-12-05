import coreWebVitals from 'eslint-config-next/core-web-vitals';
import typescript from 'eslint-config-next/typescript';

const config = [
  ...coreWebVitals,
  ...typescript,
  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/consistent-type-imports': 'error',
    },
  },
  { ignores: ['.next/**', 'node_modules/**', 'lib/content/generated/**', 'docs/design/*.js', 'docs/manual/src/**', 'docs/types-report/src/**', 'docs/slides/src/**', 'next-env.d.ts'] },
];

export default config;
