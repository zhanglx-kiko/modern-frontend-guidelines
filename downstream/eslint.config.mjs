// 下游配置包：复制到业务项目根目录。版本基线与手册一致：
// eslint 10.17 / typescript-eslint 8.76 / eslint-plugin-react-hooks 7.1 / eslint-plugin-vue 10.13
// 规则映射：FE-JS-001 no-unsafe-finally、FE-JS-002 eqeqeq(smart)、
// FE-TS-001 no-floating-promises、FE-TS-002 no-explicit-any、
// FE-REACT-002/003 react-hooks、FE-VUE-001 vue computed/props。
import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import vue from 'eslint-plugin-vue';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import vueParser from 'vue-eslint-parser';

const handbookRules = {
  'no-unsafe-finally': 'error',
  eqeqeq: ['error', 'smart']
};

export default [
  { ignores: ['**/node_modules/**', '**/dist/**', '**/.next/**', '**/.nuxt/**'] },
  {
    files: ['**/*.{js,mjs}'],
    ...js.configs.recommended,
    languageOptions: { ecmaVersion: 2022, sourceType: 'module', globals: globals.browser },
    rules: { ...js.configs.recommended.rules, ...handbookRules }
  },
  ...tseslint.configs.recommended.map((config) => ({ ...config, files: ['**/*.{ts,tsx}'] })),
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: { ...globals.browser, ...globals.es2022 },
      parser: tseslint.parser,
      parserOptions: { project: ['./tsconfig.json'], tsconfigRootDir: import.meta.dirname }
    },
    plugins: { '@typescript-eslint': tseslint.plugin },
    rules: {
      ...handbookRules,
      '@typescript-eslint/no-floating-promises': [
        'error',
        { ignoreVoid: false, ignoreIIFE: false }
      ],
      '@typescript-eslint/no-explicit-any': 'error'
    }
  },
  {
    files: ['**/*.tsx'],
    plugins: { 'react-hooks': reactHooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn'
    }
  },
  {
    files: ['**/*.vue'],
    languageOptions: {
      parser: vueParser,
      parserOptions: { parser: tseslint.parser, ecmaVersion: 2022, sourceType: 'module' }
    },
    plugins: { vue },
    rules: {
      'vue/no-side-effects-in-computed-properties': 'error',
      'vue/no-mutating-props': 'error'
    }
  }
];
