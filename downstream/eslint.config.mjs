// 下游配置包：按 README 合并到业务项目，删去不用的框架段和对应 import。
// 版本基线与手册一致：eslint 10.17 / typescript-eslint 8.76 / eslint-plugin-react-hooks 7.1 /
// eslint-plugin-vue 10.13 / angular-eslint 22.8 / eslint-plugin-svelte 3.24。
// 完整配置包覆盖 36 条正式规则，检查器登记及覆盖边界见手册 generated/gate-matrix.md。
// FE-JS-001/002/005/006/008/009、FE-TS-001/002/003、FE-GEN-001（warn）、
// FE-REACT-001/002/003（warn）/005/007、FE-VUE-001、FE-VUE-003、FE-CMP-003（下标 key 为 warn）、
// FE-HTML-001/002/004/005、FE-A11Y-001、FE-SEC-001/002/004/008（warn）、FE-API-002、
// FE-AGT-003、FE-TEST-002、FE-PERF-003、FE-SVELTE-003；FE-CSS-001/002/008（warn）在
// stylelint.config.mjs，FE-ENG-001 用同目录脚本查：node check-engines-lockfile.mjs .
// 只开应用源码、测试段关掉的：FE-TS-003、FE-PERF-003、双重断言选择器、eval 族、
// only-throw-error、switch-exhaustiveness-check、no-unsafe-*（warn）。
// 全部是切片覆盖：查得住的那一小块查死，其余照旧靠评审和测试，漏检面见手册各条 coverageSummary。
import js from '@eslint/js';
import angular from 'angular-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import svelte from 'eslint-plugin-svelte';
import vue from 'eslint-plugin-vue';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import vueParser from 'vue-eslint-parser';
import noBlankWithoutRel from './eslint-rules/no-blank-without-rel.mjs';
import noAnonymousLongLivedListener from './eslint-rules/no-anonymous-longlived-listener.mjs';
import noIndexKey from './eslint-rules/no-index-key.mjs';

// URL 解析会移除 ASCII 制表符与换行，前导 C0 控制字符和空格也会被忽略。
const javascriptUrlPattern =
  String.raw`^[\x00-\x20]*` + [...'javascript'].join(String.raw`[\t\n\r]*`) + ':';

const handbookRules = {
  'no-unsafe-finally': 'error',
  eqeqeq: ['error', 'smart']
};

// 本地插件：选择器表达不了的切片写小规则——FE-PERF-003 匿名长生命周期监听
// （要看第三个参数）、FE-CMP-003 下标作 key（要认 map 第二参，warn 级）、
// FE-SEC-008 _blank 缺 rel（【推荐】级须 warn，选择器只能 error 故写小规则）。
const lingxiaoPlugin = {
  rules: {
    'no-anonymous-longlived-listener': noAnonymousLongLivedListener,
    'no-index-key': noIndexKey,
    'no-blank-without-rel': noBlankWithoutRel
  }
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
      "MemberExpression[object.property.name='env'][property.name=/^(?:VITE|NEXT_PUBLIC|NUXT_PUBLIC|PUBLIC)_[A-Z0-9_]*(?:SECRET|PRIVATE|PASSWORD|PASSWD|TOKEN|API_?KEY|ACCESS_?KEY|CREDENTIALS?|JWT)[A-Z0-9_]*$/i]",
    message:
      'FE-SEC-002: 公开前缀环境变量会下发浏览器，名字里带 SECRET/PRIVATE/PASSWORD/PASSWD/TOKEN/API_KEY/ACCESS_KEY/CREDENTIAL/JWT 的值不得放这里。'
  },
  {
    selector:
      "MemberExpression[object.property.name='env'][property.value=/^(?:VITE|NEXT_PUBLIC|NUXT_PUBLIC|PUBLIC)_[A-Z0-9_]*(?:SECRET|PRIVATE|PASSWORD|PASSWD|TOKEN|API_?KEY|ACCESS_?KEY|CREDENTIALS?|JWT)[A-Z0-9_]*$/i]",
    message:
      'FE-SEC-002: 公开前缀环境变量会下发浏览器，名字里带 SECRET/PRIVATE/PASSWORD/PASSWD/TOKEN/API_KEY/ACCESS_KEY/CREDENTIAL/JWT 的值不得放这里。'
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
  },
  // FE-SEC-001 javascript: 字面量 href（动态拼协议查不到，仍靠评审；no-script-url
  // 会与本选择器对同一 href 双报，故不启用，赋值形态 location.href= 亦不在射程）
  {
    selector: `JSXAttribute[name.name='href'] > JSXExpressionContainer > Literal[value=/${javascriptUrlPattern}/i]`,
    message: 'FE-SEC-001: 禁止绑定 javascript: 协议 href；跳转目标必须通过协议白名单校验。'
  },
  {
    selector: `JSXAttribute[name.name='href'] > JSXExpressionContainer > TemplateLiteral[expressions.length=0][quasis.0.value.cooked=/${javascriptUrlPattern}/i]`,
    message: 'FE-SEC-001: 禁止绑定 javascript: 协议 href；跳转目标必须通过协议白名单校验。'
  },
  {
    selector: `JSXAttribute[name.name='href'][value.value=/${javascriptUrlPattern}/i]`,
    message:
      'FE-SEC-001: 禁止 javascript: 协议 href；动作改用 <button type="button">，跳转目标走协议白名单校验。'
  },
  // FE-HTML-002 div/span 挂 onClick 充当按钮（带 role 的写法放行给评审判键盘路径，
  // 无 role 的纯鼠标伪按钮直接拦）
  {
    selector:
      "JSXOpeningElement[name.name=/^(div|span)$/]:has(JSXAttribute[name.name='onClick']):not(:has(JSXAttribute[name.name='role'])):not(:has(JSXSpreadAttribute))",
    message:
      'FE-HTML-002: div/span 不得挂 onClick 充当按钮（键盘与读屏不可达）；改用 <button type="button"> 或 <a href>。'
  },
  // FE-API-002 写请求（POST/PUT/PATCH/DELETE 字面量 method）选项里没有 signal：
  // 超时与取消无从落地。spread 选项放行（signal 可能在展开对象里），GET 不查。
  {
    selector:
      "CallExpression[callee.name='fetch'] > ObjectExpression:has(Property[key.name='method'][value.value=/^(POST|PUT|PATCH|DELETE)$/i]):not(:has(Property[key.name='signal'])):not(:has(SpreadElement))",
    message:
      'FE-API-002: 写请求必须传 signal（超时/取消边界）；用 AbortSignal.timeout 或调用方 AbortController。'
  },
  {
    selector:
      "CallExpression[callee.property.name='fetch'] > ObjectExpression:has(Property[key.name='method'][value.value=/^(POST|PUT|PATCH|DELETE)$/i]):not(:has(Property[key.name='signal'])):not(:has(SpreadElement))",
    message:
      'FE-API-002: 写请求必须传 signal（超时/取消边界）；用 AbortSignal.timeout 或调用方 AbortController。'
  },
  // FE-JS-006 new Date('YYYY-MM-DD') 按 UTC 午夜解析，本地时区会差一天
  {
    selector: "NewExpression[callee.name='Date'] > Literal[value=/^\\d{4}-\\d{2}-\\d{2}$/]",
    message:
      'FE-JS-006: 禁止 new Date(日期-only 字符串)，会被当 UTC 午夜；日历日期用年月日分量构造或带时区偏移的完整时刻。'
  },
  // FE-SEC-004 令牌类键名写入 localStorage（键名启发式：token/jwt/session 字样）
  {
    selector:
      "CallExpression[callee.object.name='localStorage'][callee.property.name='setItem'] > Literal[value=/token|jwt|session/i]",
    message:
      'FE-SEC-004: 会话令牌不得存 localStorage（XSS 可直接窃取）；用 HttpOnly Cookie，显式授权头方案令牌优先内存短期存放。'
  },
  // FE-CMP-003 map 回调直接返回无 key 元素 / 裸 Fragment（条件与逻辑表达式返回、
  // 先存变量再渲染的写法查不到，仍靠评审；key 用得对不对见 no-index-key warn）
  {
    selector:
      "CallExpression[callee.property.name='map'] > ArrowFunctionExpression > JSXElement > JSXOpeningElement:not(:has(JSXAttribute[name.name='key'])):not(:has(JSXSpreadAttribute))",
    message: 'FE-CMP-003: map 渲染的元素必须有稳定 key（业务 ID），不得缺省按位置复用。'
  },
  {
    selector: "CallExpression[callee.property.name='map'] > ArrowFunctionExpression > JSXFragment",
    message: 'FE-CMP-003: map 里裸 <> Fragment 无法带 key；改用 <Fragment key={业务ID}>。'
  },
  {
    selector:
      "CallExpression[callee.property.name='map'] > ArrowFunctionExpression > BlockStatement > ReturnStatement > JSXElement > JSXOpeningElement:not(:has(JSXAttribute[name.name='key'])):not(:has(JSXSpreadAttribute))",
    message: 'FE-CMP-003: map 渲染的元素必须有稳定 key（业务 ID），不得缺省按位置复用。'
  },
  {
    selector:
      "CallExpression[callee.property.name='map'] > ArrowFunctionExpression > BlockStatement > ReturnStatement > JSXFragment",
    message: 'FE-CMP-003: map 里裸 <> Fragment 无法带 key；改用 <Fragment key={业务ID}>。'
  }
];

// 只开应用源码的选择器：FE-TS-002 双重断言 as unknown as X。tests/ 里双重断言
// 多是构造夹具/模拟对象的前提（与 FE-TS-003 同口径），测试块不带这一片。
// as any 已由 @typescript-eslint/no-explicit-any 拦截，不再叠选择器双报。
const appOnlySyntaxSelectors = [
  // FE-AGT-003 死按钮切片只检查应用源码，测试桩允许空处理函数。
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
  {
    selector: 'TSAsExpression > TSAsExpression',
    message:
      'FE-TS-002: 禁止双重断言（as unknown as X）绕过类型检查；未知数据先收窄，确有前提带理由 eslint-disable 登记。'
  }
];

// 切片规则组：FE-JS-002 的 no-empty 显式写死（此前靠 recommended 间接生效）、
// 上面的选择器、FE-PERF-003 自定义规则。测试块单独关掉 FE-PERF-003 与 FE-TS-003：
// tests/ 里非空断言是夹具前提、e2e 会在 page.evaluate 里注入匿名监听做观测，
// 在测试里开这两条只会刷屏，所以只对应用源码开。
const sliceRules = {
  'no-empty': ['error', { allowEmptyCatch: false }],
  'no-restricted-syntax': ['error', ...restrictedSyntaxSelectors, ...appOnlySyntaxSelectors],
  'lingxiao/no-anonymous-longlived-listener': 'error',
  // FE-CMP-003 下标作 key（warn：固定静态列表未必错，靠评审确认）
  'lingxiao/no-index-key': 'warn',
  // FE-SEC-008 _blank 缺 rel（warn：本条【推荐】级，不拦 CI，靠评审确认）
  'lingxiao/no-blank-without-rel': 'warn',
  // FE-SEC-001 eval 族（no-script-url 与 javascript: href 选择器双报，不启用）
  'no-eval': 'error',
  'no-implied-eval': 'error',
  'no-new-func': 'error',
  // FE-JS-005 超出安全整数的字面量在解析期就已丢精度
  'no-loss-of-precision': 'error',
  // FE-JS-009 async executor 的拒绝无人接收，new Promise 永不 settle
  'no-async-promise-executor': 'error'
};

// 测试块关掉：FE-PERF-003（e2e 注入观测监听）、双重断言选择器（夹具构造前提）、
// eval 族（正文示例运行器用 Function 构造执行文档代码，属受控测试设施）。
const testSliceRules = {
  ...sliceRules,
  'no-restricted-syntax': ['error', ...restrictedSyntaxSelectors],
  'lingxiao/no-anonymous-longlived-listener': 'off',
  'no-eval': 'off',
  'no-implied-eval': 'off',
  'no-new-func': 'off'
};

// 类型感知组（须 parserOptions.project）：应用、测试、夹具 TS 块共用。
// FE-TS-001 misused/await-thenable 默认配置；FE-GEN-001 prefer-nullish 以 warn
// 提醒（字符串原语与三元测试放行，避免把有意空串回退误报成缺陷）。
const typeAwarePromiseRules = {
  '@typescript-eslint/no-misused-promises': 'error',
  '@typescript-eslint/await-thenable': 'error',
  '@typescript-eslint/prefer-nullish-coalescing': [
    'warn',
    { ignorePrimitives: { string: true }, ignoreTernaryTests: true }
  ]
};

// 只开应用源码的类型感知组（夹具块同开以便正反例真跑；测试块不开：
// 测试里 throw 字符串、switch 不穷尽、any 扩散多是夹具前提，开了只会刷屏）。
// FE-JS-002 only-throw-error、FE-TS-002 switch 穷尽与 no-unsafe-*（warn）。
const appOnlyTypeAwareRules = {
  '@typescript-eslint/only-throw-error': [
    'error',
    {
      // TanStack Router intentionally throws these values to control route navigation.
      allow: [
        { from: 'package', package: '@tanstack/router-core', name: 'Redirect' },
        { from: 'package', package: '@tanstack/router-core', name: 'NotFoundError' }
      ]
    }
  ],
  '@typescript-eslint/switch-exhaustiveness-check': 'error',
  '@typescript-eslint/no-unsafe-assignment': 'warn',
  '@typescript-eslint/no-unsafe-call': 'warn',
  '@typescript-eslint/no-unsafe-member-access': 'warn',
  '@typescript-eslint/no-unsafe-argument': 'warn',
  '@typescript-eslint/no-unsafe-return': 'warn'
};

const testFiles = [
  '**/*.{test,spec}.{js,mjs,ts,tsx}',
  '**/tests/**/*.{js,mjs,ts,tsx}',
  '**/test/**/*.{js,mjs,ts,tsx}'
];

const nodeFiles = [
  '**/scripts/**/*.{js,mjs,cjs}',
  '**/*config.{js,mjs,cjs}',
  '**/*.config.{js,mjs,cjs}'
];

export default [
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/.next/**',
      '**/.nuxt/**',
      '**/.angular/**',
      '**/.svelte-kit/**'
    ]
  },
  {
    files: ['**/*.{js,mjs}'],
    ...js.configs.recommended,
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: { ...globals.browser, ...globals.es2022 }
    },
    plugins: { lingxiao: lingxiaoPlugin },
    rules: { ...js.configs.recommended.rules, ...handbookRules, ...sliceRules }
  },
  {
    // Node globals belong to scripts and tool configuration, not browser application modules.
    files: nodeFiles,
    languageOptions: { globals: { ...globals.node } }
  },
  ...tseslint.configs.recommended.map((config) => ({ ...config, files: ['**/*.{ts,tsx}'] })),
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: { ...globals.browser, ...globals.es2022 },
      parser: tseslint.parser,
      parserOptions: {
        project: ['./tsconfig.json'],
        tsconfigRootDir: import.meta.dirname,
        ecmaFeatures: { jsx: true }
      }
    },
    plugins: { '@typescript-eslint': tseslint.plugin, lingxiao: lingxiaoPlugin },
    rules: {
      ...handbookRules,
      '@typescript-eslint/no-floating-promises': [
        'error',
        { ignoreVoid: false, ignoreIIFE: false }
      ],
      '@typescript-eslint/no-explicit-any': 'error',
      // FE-TS-003 只开应用源码，测试段在下面关掉
      '@typescript-eslint/no-non-null-assertion': 'error',
      '@typescript-eslint/ban-ts-comment': 'error',
      ...typeAwarePromiseRules,
      ...appOnlyTypeAwareRules,
      ...sliceRules
    }
  },
  {
    // 测试代码不开 FE-TS-003 / FE-PERF-003 / 双重断言 / eval 族 / 只开应用源码的类型感知组：
    // 非空断言与 any 扩散多是夹具前提，e2e 注入观测监听也常见，开了只会刷屏。
    // 其余切片（含 .only、misused-promises、prefer-nullish warn）照常。
    files: testFiles,
    plugins: { '@typescript-eslint': tseslint.plugin, lingxiao: lingxiaoPlugin },
    rules: {
      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/only-throw-error': 'off',
      '@typescript-eslint/switch-exhaustiveness-check': 'off',
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-call': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/no-unsafe-argument': 'off',
      '@typescript-eslint/no-unsafe-return': 'off',
      ...testSliceRules
    }
  },
  // React 段：不用 React 时连同顶部 reactHooks import 一起删。混合项目请收窄 reactPattern。
  // 同名规则会整体覆盖，按应用和测试各自的选择器列表追加 React 专属检查。
  ...['**/*.tsx'].flatMap((reactPattern) => [
    {
      files: [reactPattern],
      plugins: { 'react-hooks': reactHooks },
      rules: {
        'react-hooks/rules-of-hooks': 'error',
        'react-hooks/exhaustive-deps': 'error',
        // FE-REACT-001 渲染纯度族 / FE-REACT-003 派生状态进 Effect（warn）
        'react-hooks/purity': 'error',
        'react-hooks/immutability': 'error',
        'react-hooks/globals': 'error',
        'react-hooks/set-state-in-render': 'error',
        'react-hooks/static-components': 'error',
        'react-hooks/no-deriving-state-in-effects': 'warn'
      }
    },
    ...[
      { files: [reactPattern], rules: sliceRules },
      { files: testFiles.map((pattern) => [reactPattern, pattern]), rules: testSliceRules }
    ].map(({ files, rules }) => ({
      files,
      rules: {
        'no-restricted-syntax': [
          ...rules['no-restricted-syntax'],
          {
            selector:
              "JSXOpeningElement[name.name=/^(input|textarea|select)$/]:has(JSXAttribute[name.name='value']):not(:has(JSXAttribute[name.name='onChange'])):not(:has(JSXAttribute[name.name='readOnly'])):not(:has(JSXAttribute[name.name='type'][value.value=/^(hidden|submit|button|reset|checkbox|radio|file)$/])):not(:has(JSXSpreadAttribute))",
            message:
              'FE-REACT-005: 受控 value 必须配 onChange 同步回写；确属只读展示请显式 readOnly。'
          }
        ]
      }
    }))
  ]),
  // Vue 段：不用 Vue 时连同顶部 vue 和 vueParser import 一起删。
  {
    files: ['**/*.vue'],
    languageOptions: {
      parser: vueParser,
      parserOptions: {
        parser: tseslint.parser,
        ecmaVersion: 2022,
        sourceType: 'module',
        extraFileExtensions: ['.vue']
      }
    },
    plugins: { '@typescript-eslint': tseslint.plugin, vue, lingxiao: lingxiaoPlugin },
    rules: {
      ...handbookRules,
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-non-null-assertion': 'error',
      '@typescript-eslint/ban-ts-comment': 'error',
      'vue/no-side-effects-in-computed-properties': 'error',
      'vue/no-mutating-props': 'error',
      'vue/no-async-in-computed-properties': 'error',
      // FE-HTML-001 / FE-SEC-001 / FE-CMP-003 / FE-SEC-008 的 Vue 模板切片
      'vue/html-button-has-type': 'error',
      'vue/no-v-html': 'error',
      'vue/require-v-for-key': 'error',
      'vue/no-template-target-blank': 'warn',
      // FE-HTML-004 Vue 模板 img 缺 alt（:alt 与 v-bind 展开放行）
      'vue/no-restricted-syntax': [
        'error',
        {
          selector:
            "VElement[name='img']:not(:has(VAttribute[directive=false][key.name='alt'])):not(:has(VAttribute[directive=true][key.name.name='bind'][key.argument.name='alt'])):not(:has(VAttribute[directive=true][key.name.name='bind'][key.argument=null]))",
          message: 'FE-HTML-004: <img> 必须有 alt；纯装饰图写 alt=""，信息图写等价文本。'
        },
        {
          selector: `VAttribute[directive=false][key.name='href'][value.value=/${javascriptUrlPattern}/i]`,
          message: 'FE-SEC-001: 禁止 javascript: 协议 href；动作改用 <button type="button">。'
        },
        {
          selector: `VAttribute[directive=true][key.name.name='bind'][key.argument.name='href'][value.expression.value=/${javascriptUrlPattern}/i]`,
          message: 'FE-SEC-001: 禁止绑定 javascript: 协议 href；跳转目标必须通过协议白名单校验。'
        }
      ],
      // Vue script 段与 TS 块同口径的切片选择器
      ...sliceRules
    }
  },
  // Angular 段：不用 Angular 的项目整段删掉（含顶部 angular import）。
  ...angular.configs.tsRecommended.map((config) => ({ ...config, files: ['src/**/*.ts'] })),
  {
    files: ['src/**/*.ts'],
    processor: angular.processInlineTemplates,
    rules: {
      '@angular-eslint/directive-selector': [
        'error',
        { type: 'attribute', prefix: 'app', style: 'camelCase' }
      ],
      '@angular-eslint/component-selector': [
        'error',
        { type: 'element', prefix: 'app', style: 'kebab-case' }
      ]
    }
  },
  ...[...angular.configs.templateRecommended, ...angular.configs.templateAccessibility].map(
    (config) => ({ ...config, files: ['src/**/*.html'] })
  ),
  {
    files: ['src/**/*.html'],
    rules: {
      // FE-HTML-001 / FE-HTML-004 / FE-HTML-002 的 Angular 模板切片
      '@angular-eslint/template/button-has-type': 'error',
      '@angular-eslint/template/alt-text': 'error',
      '@angular-eslint/template/click-events-have-key-events': 'error'
    }
  },
  // Svelte 段：不用 Svelte 的项目整段删掉（含顶部 svelte import）。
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
    files: ['**/*.svelte'],
    rules: {
      // FE-HTML-001 / FE-SVELTE-003 / FE-SEC-001 的 Svelte 模板切片
      'svelte/button-has-type': 'error',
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
];
