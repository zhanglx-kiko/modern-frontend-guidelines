import js from '@eslint/js';
import eslintConfigPrettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import vue from 'eslint-plugin-vue';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import vueParser from 'vue-eslint-parser';
import noAnonymousLongLivedListener from './scripts/eslint-rules/no-anonymous-longlived-listener.mjs';

// 本地插件：FE-PERF-003 的匿名长生命周期监听检查，选择器表达不了“看第三个参数”，故写小规则。
const lingxiaoPlugin = {
  rules: { 'no-anonymous-longlived-listener': noAnonymousLongLivedListener }
};

// 切片选择器（no-restricted-syntax 一个键承载多条规则的切片，诊断消息里带规则 ID）。
// 没有 jsx-a11y，JSX 侧靠选择器顶上；带 {...spread} 的元素一律放行，宁可漏检不误报。
// JSX / .only 选择器在非 JSX、非测试文件里天然不命中，所以各源码块共用同一份，
// 免得某块漏配、登记的覆盖和实际对不上。
const restrictedSyntaxSelectors = [
  // FE-SEC-001 危险 HTML 注入点（绊线：净化后使用须 eslint-disable 并登记豁免，
  // 与规则本身“每处豁免登记数据来源与白名单”的要求对齐）
  {
    selector:
      "AssignmentExpression[left.type='MemberExpression'][left.property.name=/^(innerHTML|outerHTML)$/]",
    message:
      'FE-SEC-001: 禁止直接写 innerHTML/outerHTML；纯文本用 textContent，富文本经白名单净化器后以带理由的 eslint-disable 豁免登记。'
  },
  {
    selector: "CallExpression[callee.property.name='insertAdjacentHTML']",
    message: 'FE-SEC-001: 禁止 insertAdjacentHTML 直写；同 innerHTML 口径。'
  },
  {
    selector: "CallExpression[callee.object.name='document'][callee.property.name=/^write(ln)?$/]",
    message: 'FE-SEC-001: 禁止 document.write/writeln。'
  },
  {
    selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
    message:
      'FE-SEC-001: dangerouslySetInnerHTML 须经白名单净化并以带理由的 eslint-disable 登记豁免。'
  },
  // FE-SEC-002 公开前缀环境变量名里带密钥词（process.env.X / import.meta.env.X）
  {
    selector:
      "MemberExpression[object.property.name='env'][property.name=/^(VITE|NEXT_PUBLIC|NUXT_PUBLIC|PUBLIC)_.*(SECRET|PRIVATE|PASSWORD|TOKEN)/]",
    message:
      'FE-SEC-002: 公开前缀环境变量会下发浏览器，名字里带 SECRET/PRIVATE/PASSWORD/TOKEN 的值不得放这里。'
  },
  {
    selector:
      "MemberExpression[object.property.name='env'][property.value=/^(VITE|NEXT_PUBLIC|NUXT_PUBLIC|PUBLIC)_.*(SECRET|PRIVATE|PASSWORD|TOKEN)/]",
    message:
      'FE-SEC-002: 公开前缀环境变量会下发浏览器，名字里带 SECRET/PRIVATE/PASSWORD/TOKEN 的值不得放这里。'
  },
  // FE-SEC-002 target="_blank" 须 rel 同时含 noopener 与 noreferrer（缺哪个报哪个）
  {
    selector:
      "JSXOpeningElement[name.name='a']:has(JSXAttribute[name.name='target'][value.value='_blank']):not(:has(JSXSpreadAttribute)):not(:has(JSXAttribute[name.name='rel'][value.value=/noopener/]))",
    message: 'FE-SEC-002: target="_blank" 必须显式 rel="noopener noreferrer"（缺 noopener）。'
  },
  {
    selector:
      "JSXOpeningElement[name.name='a']:has(JSXAttribute[name.name='target'][value.value='_blank']):not(:has(JSXSpreadAttribute)):not(:has(JSXAttribute[name.name='rel'][value.value=/noreferrer/]))",
    message: 'FE-SEC-002: target="_blank" 必须显式 rel="noopener noreferrer"（缺 noreferrer）。'
  },
  // FE-JS-002 静默吞错切片：.catch(() => {}) / .catch(() => null)（空 catch 块由 no-empty 管）
  {
    selector:
      "CallExpression[callee.property.name='catch'] > ArrowFunctionExpression[body.type='BlockStatement'][body.body.length=0]",
    message: 'FE-JS-002: 禁止 .catch(() => {}) 静默吞错；重抛、进错误态或受控上报三选一。'
  },
  {
    selector:
      "CallExpression[callee.property.name='catch'] > ArrowFunctionExpression[body.type='Literal'][body.value=null]",
    message: 'FE-JS-002: 禁止无日志无反馈的 .catch(() => null)；确属降级须记录原因。'
  },
  // FE-HTML-001 button 缺 type / type 字面量非法（command/commandfor 例外放行）
  {
    selector:
      "JSXOpeningElement[name.name='button']:not(:has(JSXAttribute[name.name='type'])):not(:has(JSXAttribute[name.name='command'])):not(:has(JSXAttribute[name.name='commandfor'])):not(:has(JSXSpreadAttribute))",
    message: 'FE-HTML-001: <button> 必须显式声明 type="submit|button|reset"，不得依赖默认 submit。'
  },
  {
    selector:
      "JSXOpeningElement[name.name='button'] > JSXAttribute[name.name='type'][value.value=/^(?!submit$|button$|reset$).+$/]",
    message:
      'FE-HTML-001: <button> 的 type 字面量只能是 submit/button/reset，非法值会被当作 submit。'
  },
  // FE-HTML-002 href="#" / href="" 占位；无 href 的 <a> 挂 onClick 充当按钮
  {
    selector: "JSXAttribute[name.name='href'][value.value=/^#?$/]",
    message: 'FE-HTML-002: 禁止 href="#" 或 href="" 充当按钮；动作改用 <button type="button">。'
  },
  {
    selector:
      "JSXOpeningElement[name.name='a']:has(JSXAttribute[name.name='onClick']):not(:has(JSXAttribute[name.name='href'])):not(:has(JSXSpreadAttribute))",
    message: 'FE-HTML-002: 无 href 的 <a> 不得挂 onClick 充当按钮；改用 <button type="button">。'
  },
  // FE-HTML-004 img 缺 alt（alt="" 装饰图放行，只查属性存在）
  {
    selector:
      "JSXOpeningElement[name.name='img']:not(:has(JSXAttribute[name.name='alt'])):not(:has(JSXSpreadAttribute))",
    message: 'FE-HTML-004: <img> 必须有 alt；纯装饰图写 alt=""，信息图写等价文本。'
  },
  // FE-HTML-005 a/button 内嵌交互控件
  {
    selector:
      'JSXElement[openingElement.name.name=/^(a|button)$/] JSXElement[openingElement.name.name=/^(button|a|input|select|textarea)$/]',
    message: 'FE-HTML-005: 链接/按钮内不得再嵌交互控件；标题链接与操作按钮并列放。'
  },
  // FE-A11Y-001 正数 tabindex（表达式字面量与字符串字面量两种写法）
  {
    selector: 'JSXAttribute[name.name=/^(tabIndex|tabindex)$/][value.expression.value>0]',
    message: 'FE-A11Y-001: 禁止正数 tabindex 制造焦点顺序；用 DOM 顺序，程序移焦用 tabIndex={-1}。'
  },
  {
    selector: 'JSXAttribute[name.name=/^(tabIndex|tabindex)$/][value.value=/^[1-9][0-9]*$/]',
    message: 'FE-A11Y-001: 禁止正数 tabindex 制造焦点顺序；用 DOM 顺序，程序移焦用 tabindex="-1"。'
  },
  // FE-AGT-003 死按钮切片：空处理函数 / 只打 console 的处理函数
  {
    selector:
      "JSXAttribute[name.name=/^on[A-Z]/] > JSXExpressionContainer > ArrowFunctionExpression[body.type='BlockStatement'][body.body.length=0]",
    message: 'FE-AGT-003: 禁止交付空事件处理函数（死按钮）；接通真实动作或不要渲染该控件。'
  },
  {
    selector:
      "JSXAttribute[name.name=/^on[A-Z]/] > JSXExpressionContainer > ArrowFunctionExpression[body.type='CallExpression'][body.callee.object.name='console']",
    message: 'FE-AGT-003: 禁止仅 console.log 的事件处理函数充当功能；接通真实动作或不要渲染该控件。'
  },
  // FE-TEST-002 提交进仓的 .only 会让整套用例静默缩水
  {
    selector:
      "CallExpression[callee.property.name='only'][callee.object.name=/^(it|test|describe|suite|context)$/]",
    message: 'FE-TEST-002: 禁止提交 .only，整套用例会被静默跳过；本地调试后务必去掉。'
  },
  {
    selector:
      "CallExpression[callee.property.name='only'][callee.object.property.name=/^(describe|test|it)$/]",
    message: 'FE-TEST-002: 禁止提交 .only，整套用例会被静默跳过；本地调试后务必去掉。'
  }
];

// 切片规则组：FE-JS-002 的 no-empty 显式写死（此前靠 recommended 间接生效）、
// 上面的选择器、FE-PERF-003 自定义规则。测试块单独关掉 FE-PERF-003 与 FE-TS-003：
// tests/ 里非空断言是夹具前提、e2e 会在 page.evaluate 里注入匿名监听做观测，
// 在测试里开这两条只会刷屏，所以只对应用源码开。
const sliceRules = {
  'no-empty': ['error', { allowEmptyCatch: false }],
  'no-restricted-syntax': ['error', ...restrictedSyntaxSelectors],
  'lingxiao/no-anonymous-longlived-listener': 'error'
};

const testSliceRules = {
  ...sliceRules,
  'lingxiao/no-anonymous-longlived-listener': 'off'
};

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
      plugins: {
        lingxiao: lingxiaoPlugin
      },
      rules: {
        ...js.configs.recommended.rules,
        // 正式手册规则映射：FE-JS-001
        'no-unsafe-finally': 'error',
        // 正式手册规则映射：FE-JS-002（smart 模式放行 x == null 判空）
        eqeqeq: ['error', 'smart'],
        ...sliceRules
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
      plugins: {
        lingxiao: lingxiaoPlugin
      },
      rules: {
        ...js.configs.recommended.rules,
        // 正式手册规则映射：FE-JS-001
        'no-unsafe-finally': 'error',
        // 正式手册规则映射：FE-JS-002（smart 模式放行 x == null 判空）
        eqeqeq: ['error', 'smart'],
        ...sliceRules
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
        '@typescript-eslint': tseslint.plugin,
        lingxiao: lingxiaoPlugin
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
        '@typescript-eslint/no-explicit-any': 'error',
        // 正式手册规则映射：FE-TS-003（只开应用源码，测试块 off）
        '@typescript-eslint/no-non-null-assertion': 'error',
        ...sliceRules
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
        '@typescript-eslint': tseslint.plugin,
        lingxiao: lingxiaoPlugin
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
        '@typescript-eslint/no-explicit-any': 'error',
        // FE-TS-003 / FE-PERF-003 只对应用源码开，测试块明确 off
        '@typescript-eslint/no-non-null-assertion': 'off',
        ...testSliceRules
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
        '@typescript-eslint': tseslint.plugin,
        lingxiao: lingxiaoPlugin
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
        '@typescript-eslint/no-explicit-any': 'error',
        // 正式手册规则映射：FE-TS-003
        '@typescript-eslint/no-non-null-assertion': 'error',
        ...sliceRules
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
        'react-hooks': reactHooks,
        lingxiao: lingxiaoPlugin
      },
      rules: {
        // 正式手册规则映射：FE-JS-001 / FE-JS-002 / FE-TS-002
        'no-unsafe-finally': 'error',
        eqeqeq: ['error', 'smart'],
        '@typescript-eslint/no-explicit-any': 'error',
        // 正式手册规则映射：FE-TS-003（应用源码）
        '@typescript-eslint/no-non-null-assertion': 'error',
        // 正式手册规则映射：FE-REACT-002
        'react-hooks/rules-of-hooks': 'error',
        // 正式手册规则映射：FE-REACT-003
        'react-hooks/exhaustive-deps': 'warn',
        ...sliceRules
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
        'vue/no-mutating-props': 'error',
        // 正式手册规则映射：FE-HTML-001 / FE-SEC-001 / FE-CMP-003 的 Vue 模板切片
        'vue/html-button-has-type': 'error',
        'vue/no-v-html': 'error',
        'vue/require-v-for-key': 'error'
      }
    },
    eslintConfigPrettier
  ];
}

export default createEslintConfig();
