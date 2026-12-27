import svelte from 'eslint-plugin-svelte';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: ['build/**', '.svelte-kit/**', 'node_modules/**']
  },
  ...tseslint.configs.recommended,
  ...svelte.configs.recommended,
  {
    files: ['**/*.svelte', '**/*.svelte.ts', '**/*.svelte.js'],
    languageOptions: {
      parserOptions: {
        extraFileExtensions: ['.svelte'],
        parser: tseslint.parser
      }
    }
  },
  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'error'
    }
  },
  {
    files: ['**/*.svelte'],
    rules: {
      // 正式手册规则映射：FE-HTML-001（recommended 不含此键，显式启用）
      'svelte/button-has-type': 'error',
      // 正式手册规则映射：FE-SVELTE-003 / FE-SEC-001（已在 recommended 内，显式登记防上游改名漏检）
      'svelte/require-each-key': 'error',
      'svelte/no-at-html-tags': 'error'
    }
  }
);
