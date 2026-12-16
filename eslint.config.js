import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import tseslint from 'typescript-eslint';

/**
 * Architectural boundaries are enforced here, not only described in the report:
 *  - a feature may use another feature ONLY through its public API (features/<name>/index.ts);
 *  - shared/ must not depend on features/, pages/ or app/;
 *  - features/ must not depend on pages/ or app/ (except the typed store hooks).
 */
const featureDeepImport = {
  group: ['@/features/*/*'],
  message: 'Import other features only through their public API: "@/features/<name>".',
};

export default tseslint.config(
  { ignores: ['dist', 'coverage', 'public/mockServiceWorker.js'] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ['**/*.{ts,tsx}'],
    languageOptions: { ecmaVersion: 2022, globals: globals.browser },
    plugins: { 'react-hooks': reactHooks, 'react-refresh': reactRefresh },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      '@typescript-eslint/consistent-type-imports': 'error',
    },
  },
  {
    files: ['src/features/**/*.{ts,tsx}', 'src/pages/**/*.{ts,tsx}', 'src/app/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [featureDeepImport] }],
    },
  },
  {
    files: ['src/shared/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['@/features/*', '@/pages/*', '@/app/*'], message: 'shared/ is the lowest layer and must stay feature-agnostic.' },
          ],
        },
      ],
    },
  },
  {
    files: ['src/features/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            featureDeepImport,
            { group: ['@/pages/*'], message: 'features/ must not depend on pages/.' },
            { regex: '^@/app/(?!store/hooks$)', message: 'features/ may only use the typed store hooks from app/store/hooks.' },
          ],
        },
      ],
    },
  },
);
