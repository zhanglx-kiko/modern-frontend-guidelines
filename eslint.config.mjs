import js from '@eslint/js';
import eslintConfigPrettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import vue from 'eslint-plugin-vue';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import vueParser from 'vue-eslint-parser';

/**
 * 构建 ESLint 10 Flat Config。
 * - 默认运行（npm run lint）排除教学违规夹具 fixtures/lint/violations/**，同时严格检查生产源码、脚本、测试、合规夹具及 React/Vue 示例核心源码。
 * - 专项夹具验证（npm run verify:fixtures）通过 includeViolations: true 启用完全相同的规则配置，实测违规夹具精准命中预期规则。
 * - Angular（angular-eslint）与 Svelte（eslint-plugin-svelte）示例各自维护与框架 CLI 对齐的独立配置，由 npm run verify:examples 统一验收。
 */
export function createEslintConfig({ includeViolations = false } = {}) {
  const ignores = [
    '**/node_modules/**',
    '**/dist/**',
    '**/.next/**',
    '**/.nuxt/**',
    '**/.output/**',
    '**/.nitro/**',
    '**/.angular/**',
    '**/.svelte-kit/**',
    'site/.vitepress/**',
    'coverage/**',
    'playwright-report/**',
    'test-results/**',
    'generated/**',
    'downstream/**',
    'fixtures/rule-validation/**',
    'examples/angular/**',
    'examples/svelte-kit/**',
    'examples/react-next/next-env.d.ts',
    'examples/react-next/next.config.*',
    'examples/vue-nuxt/nuxt.config.*'
  ];

  if (!includeViolations) {
    ignores.push('fixtures/lint/violations/**');
  }

  return [
    {
      name: 'lingxiao/global-ignores',
      ignores
    },
    {
      name: 'lingxiao/js-node-scripts-and-configs',
      files: ['scripts/**/*.mjs', '*.mjs'],
      ...js.configs.recommended,
      languageOptions: {
        ecmaVersion: 2022,
        sourceType: 'module',
        globals: {
          ...globals.node
        }
      },
      rules: {
        ...js.configs.recommended.rules,
        // 正式手册规则映射：FE-JS-001
        'no-unsafe-finally': 'error',
        // 正式手册规则映射：FE-JS-002（smart 模式放行 x == null 判空）
        eqeqeq: ['error', 'smart']
      }
    },
    {
      name: 'lingxiao/js-lint-fixtures',
      files: ['fixtures/lint/**/*.js'],
      ...js.configs.recommended,
      languageOptions: {
        ecmaVersion: 2022,
        sourceType: 'module',
        globals: {
          ...globals.es2022
        }
      },
      rules: {
        ...js.configs.recommended.rules,
        // 正式手册规则映射：FE-JS-001
        'no-unsafe-finally': 'error',
        // 正式手册规则映射：FE-JS-002（smart 模式放行 x == null 判空）
        eqeqeq: ['error', 'smart']
      }
    },
    ...tseslint.configs.recommended.map((config) => ({
      ...config,
      files: [
        'examples/rule-explorer/src/**/*.ts',
        'tests/**/*.ts',
        'vite.config.ts',
        'vitest.config.ts',
        'playwright.config.ts'
      ]
    })),
    {
      name: 'lingxiao/ts-app-typechecked',
      files: ['examples/rule-explorer/src/**/*.ts'],
      languageOptions: {
        ecmaVersion: 2022,
        sourceType: 'module',
        globals: {
          ...globals.browser,
          ...globals.es2022
        },
        parser: tseslint.parser,
        parserOptions: {
          project: ['./tsconfig.app.json'],
          tsconfigRootDir: import.meta.dirname
        }
      },
      plugins: {
        '@typescript-eslint': tseslint.plugin
      },
      rules: {
        // 正式手册规则映射：FE-JS-001
        'no-unsafe-finally': 'error',
        // 正式手册规则映射：FE-JS-002
        eqeqeq: ['error', 'smart'],
        // 正式手册规则映射：FE-TS-001（明确设置 ignoreVoid: false）
        '@typescript-eslint/no-floating-promises': [
          'error',
          {
            ignoreVoid: false,
            ignoreIIFE: false
          }
        ],
        // 正式手册规则映射：FE-TS-002
        '@typescript-eslint/no-explicit-any': 'error'
      }
    },
    {
      name: 'lingxiao/ts-tests-and-configs-typechecked',
      files: ['tests/**/*.ts', 'vite.config.ts', 'vitest.config.ts', 'playwright.config.ts'],
      languageOptions: {
        ecmaVersion: 2022,
        sourceType: 'module',
        globals: {
          ...globals.node,
          ...globals.browser,
          ...globals.es2022
        },
        parser: tseslint.parser,
        parserOptions: {
          project: ['./tsconfig.node.json'],
          tsconfigRootDir: import.meta.dirname
        }
      },
      plugins: {
        '@typescript-eslint': tseslint.plugin
      },
      rules: {
        // 正式手册规则映射：FE-JS-001
        'no-unsafe-finally': 'error',
        // 正式手册规则映射：FE-JS-002
        eqeqeq: ['error', 'smart'],
        // 正式手册规则映射：FE-TS-001（明确设置 ignoreVoid: false）
        '@typescript-eslint/no-floating-promises': [
          'error',
          {
            ignoreVoid: false,
            ignoreIIFE: false
          }
        ],
        // 正式手册规则映射：FE-TS-002
        '@typescript-eslint/no-explicit-any': 'error'
      }
    },
    ...tseslint.configs.recommended.map((config) => ({
      ...config,
      files: ['fixtures/lint/**/*.ts']
    })),
    {
      name: 'lingxiao/ts-lint-fixtures-typechecked',
      files: ['fixtures/lint/**/*.ts'],
      languageOptions: {
        ecmaVersion: 2022,
        sourceType: 'module',
        globals: {
          ...globals.es2022
        },
        parser: tseslint.parser,
        parserOptions: {
          project: ['./tsconfig.fixtures.json'],
          tsconfigRootDir: import.meta.dirname
        }
      },
      plugins: {
        '@typescript-eslint': tseslint.plugin
      },
      rules: {
        // 正式手册规则映射：FE-JS-001
        'no-unsafe-finally': 'error',
        // 正式手册规则映射：FE-JS-002
        eqeqeq: ['error', 'smart'],
        // 正式手册规则映射：FE-TS-001（明确设置 ignoreVoid: false）
        '@typescript-eslint/no-floating-promises': [
          'error',
          {
            ignoreVoid: false,
            ignoreIIFE: false
          }
        ],
        // 正式手册规则映射：FE-TS-002
        '@typescript-eslint/no-explicit-any': 'error'
      }
    },
    {
      name: 'lingxiao/react-hooks-tsx',
      files: ['fixtures/lint/**/*.tsx', 'examples/react-next/src/**/*.tsx'],
      languageOptions: {
        ecmaVersion: 2022,
        sourceType: 'module',
        globals: {
          ...globals.browser,
          ...globals.node,
          ...globals.es2022
        },
        parser: tseslint.parser,
        parserOptions: {
          ecmaFeatures: {
            jsx: true
          }
        }
      },
      plugins: {
        '@typescript-eslint': tseslint.plugin,
        'react-hooks': reactHooks
      },
      rules: {
        // 正式手册规则映射：FE-JS-001 / FE-JS-002 / FE-TS-002
        'no-unsafe-finally': 'error',
        eqeqeq: ['error', 'smart'],
        '@typescript-eslint/no-explicit-any': 'error',
        // 正式手册规则映射：FE-REACT-002
        'react-hooks/rules-of-hooks': 'error',
        // 正式手册规则映射：FE-REACT-003
        'react-hooks/exhaustive-deps': 'warn'
      }
    },
    {
      name: 'lingxiao/vue-sfc',
      files: ['fixtures/lint/**/*.vue', 'examples/vue-nuxt/**/*.vue'],
      languageOptions: {
        ecmaVersion: 2022,
        sourceType: 'module',
        globals: {
          ...globals.browser,
          ...globals.es2022
        },
        parser: vueParser,
        parserOptions: {
          parser: tseslint.parser,
          ecmaVersion: 2022,
          sourceType: 'module',
          extraFileExtensions: ['.vue']
        }
      },
      plugins: {
        '@typescript-eslint': tseslint.plugin,
        vue
      },
      rules: {
        // 正式手册规则映射：FE-JS-001 / FE-JS-002 / FE-TS-002
        'no-unsafe-finally': 'error',
        eqeqeq: ['error', 'smart'],
        '@typescript-eslint/no-explicit-any': 'error',
        // 正式手册规则映射：FE-VUE-001
        'vue/no-side-effects-in-computed-properties': 'error',
        'vue/no-mutating-props': 'error'
      }
    },
    eslintConfigPrettier
  ];
}

export default createEslintConfig();
