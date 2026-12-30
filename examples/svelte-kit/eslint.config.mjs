import svelte from 'eslint-plugin-svelte';
import tseslint from 'typescript-eslint';

// URL 解析会移除 ASCII 制表符与换行，前导 C0 控制字符和空格也会被忽略。
const javascriptUrlPattern =
  String.raw`^[\x00-\x20]*` + [...'javascript'].join(String.raw`[\t\n\r]*`) + ':';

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
      'svelte/no-at-html-tags': 'error',
      'no-restricted-syntax': [
        'error',
        {
          selector: `SvelteAttribute[key.name='href'][value.0.value=/${javascriptUrlPattern}/i]`,
          message: 'FE-SEC-001: 禁止 javascript: 协议 href；动作改用 <button type="button">。'
        },
        {
          selector: `SvelteAttribute[key.name='href'][value.0.expression.value=/${javascriptUrlPattern}/i]`,
          message: 'FE-SEC-001: 禁止绑定 javascript: 协议 href；跳转目标必须通过协议白名单校验。'
        }
      ]
    }
  }
);
