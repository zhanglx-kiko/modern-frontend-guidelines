---
id: FE-JS-008
titleZh: 默认使用严格相等，判空只对普通业务值用 == null
titleEn: Use strict equality by default; reserve == null for ordinary business values
summaryEn: 'Use strict equality by default. Ordinary nullish checks exclude document.all from their domain. ESLint smart exemptions do not guarantee coercion-free comparisons.'
level: 强制
chapter: '04'
domain: JS
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - browser
    - node
    - worker
    - universal
  phases:
    - authoring
    - build
    - ssr
    - client-runtime
    - test
  languages:
    - javascript
    - typescript
  languageVersion: ES2022+
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 常规相等性比较与空值判定
sources:
  - key: eslint-eqeqeq
    basis: 'ESLint 10.17.0 的 eqeqeq smart 选项放行 null 字面量、typeof 和两个同类型字面量的比较。这些是语法豁免。'
    boundary: 'eqeqeq: ["error", "smart"] 属于静态操作符检查且放行范围包含 typeof 与同类型字面量（不仅限于 x == null），同时无法检查判空输入的值域是否含带 [[IsHTMLDDA]] 的宿主对象。'
  - key: ecma-equality-operators
    basis: 'ECMA-262（第 17 版，ECMAScript 2026）7.2.13 IsLooselyEqual 与 7.2.14 IsStrictlyEqual 精确定义了宽松相等的跨类型强制转换（及 null/undefined 彼此对称相等）与严格相等无类型转换的求值规则。'
    boundary: '宽松相等 == 在语言语法上合法；默认禁止触发隐式类型转换的比较属于工程可靠性规约。'
  - key: ecma-ishtmldda
    basis: 'ECMA-262 附录 B.3.6 说明宿主对象的 [[IsHTMLDDA]] 内部槽影响宽松相等与 typeof 等操作。'
    boundary: '浏览器必须支持这一历史行为，不能推广为所有宿主中普通对象的规则。'
  - key: html-all-collection
    basis: 'HTML 标准赋予 HTMLAllCollection 对象 [[IsHTMLDDA]] 内部槽，document.all 是具体例子。'
    boundary: '这一兼容特例不改变普通业务数据中数字零、布尔假和空字符串的判空结果。'
  - key: lx-engineering-policy
    basis: '凌霄版将“工程风格默认 === / !==（仅建议在双判 null/undefined 时使用 x == null）”确立为 JavaScript 运行时强制基线。'
    boundary: 'x == null 只对不含 HTMLAllCollection 的普通业务值成立；值域含宿主对象时必须严格双判。'
verification:
  methods:
    - static
    - browser
    - unit
    - manual
  coverage: partial
  coverageSummary: '生产 ESLint 10.17.0 的 eqeqeq smart 拦截普通变量宽松比较，但不能保证豁免表达式没有转换；typeof 与同类型字面量比较被 smart 放行，仍须评审改严格比较。Chromium 回归覆盖 document.all 和装箱字符串。'
  checkers:
    - tool: ESLint
      ruleKey: eqeqeq
      configRef: eslint.config.mjs
      optionsSummary: "['error', 'smart']（按语法放行 null 字面量、typeof 及同类型字面量比较，不证明没有转换）"
      severity: error
      requireTypeInfo: false
      targetScopes:
        - node-js-scripts
        - app-ts
        - unit-test-ts
      targetPaths:
        - scripts/generate.mjs
        - examples/rule-explorer/src/controller.ts
        - tests/unit/contracts.test.ts
  fixtures:
    - fixtures/lint/compliant/fe-js-008-strict-equality.js
    - fixtures/lint/violations/fe-js-008-loose-equality.js
  tests:
    - tests/e2e/rule-explorer.real.spec.ts
    - scripts/verify-fixtures.mjs
    - tests/unit/doc-examples.test.ts
  manualReviewPoints:
    - '检查判空输入是否可能包含 document.all，其余比较包括 typeof 均优先使用严格比较'
exceptions:
  allowed: true
  summary: '仅对不含 HTMLAllCollection 的普通业务值允许使用 x == null 判空或 x != null 判非空。'
  conditions:
    - '若值域可能包含带 IsHTMLDDA 内部槽的对象，必须按所需逻辑使用严格双判，不依赖宽松比较'
    - '需要区分 NaN 相等性或 +0/-0 差异时，应使用 Number.isNaN() 或 Object.is() 而非 ==='
  approvalAndVerification: '相等性比较由 ESLint eqeqeq smart 规则（含正反例夹具与生产探针）与人工评审共同把关。'
relatedRules:
  - FE-JS-002
  - FE-JS-009
  - FE-TS-001
  - FE-GEN-001
keywords:
  zh:
    - 严格相等
    - eqeqeq
    - 隐式类型转换
    - 判空
    - document.all
    - 宽松相等
  en:
    - strict equality
    - eqeqeq smart
    - type coercion
    - nullish check
    - document.all
---

## 正文规定

1. **默认使用严格相等（`===` / `!==`），杜绝隐式类型转换比较**：
   - 常规值比较必须使用 `===` 与 `!==`，禁止依赖 `==` / `!=` 触发字符串、布尔与数字之间的隐式类型转换；
   - **普通业务值判空**。排除带 `[[IsHTMLDDA]]` 内部槽的对象后，`value == null` 等价于 `value === null || value === undefined`。判非空的 `value != null` 等价于 `value !== null && value !== undefined`。对可能包含浏览器 `document.all` 的输入，必须使用严格双判。
   - **工具边界**。ESLint 的 `eqeqeq: ['error', 'smart']` 放行与 `null` 字面量比较、`typeof` 比较和两个同类型字面量比较。手册仍要求后两类使用严格比较。数值输入下，`typeof value == new String('number')` 可通过该规则且结果为真，改为 `===` 却为假。

## 原因与典型错误后果

**宽松相等的隐式转换陷阱**：依据 ECMA-262 宽松相等算法，`'' == 0`、`0 == false`、`'0' == false`、`[] == false`、`' \t\n ' == 0` 全部求值为 `true`，而 `null == 0` 却为 `false`。一旦后端字段或表单字符串发生类型变化，`==` 往往把错误分支判定为命中，引发静默逻辑错误。`0`、`false`、`""` 都不宽松等于 `null`。浏览器中的 `document.all` 是例外，它与 `null`、`undefined` 分别宽松相等，严格比较却都不相等。

## 正例

```js
export function classifyPanelIds(panelIds) {
  // eqeqeq smart 允许显式判空 value == null；常规比较一律使用 === / !==
  if (panelIds == null || panelIds.length === 0) {
    return 'empty';
  }
  if (typeof panelIds === 'string') {
    throw new TypeError('panelIds 须为编号数组，传字符串会被逐字拆开');
  }
  return panelIds.length === 1 ? 'single' : 'multiple';
}
```

## 反例

```js
export function classifyPanelIdsUnsafe(panelIds, statusCode) {
  // 违规：宽松比较引发隐式类型转换（如 '' == 0、'0' == false）
  if (statusCode == 0 || panelIds.length == false) {
    return 'empty';
  }
  return 'ready';
}
```

## 例外与不适用条件

- 对任意宿主对象要求精确判空时，不能用 `typeof value === "undefined"` 替代严格双判，浏览器中 `typeof document.all` 也返回 `"undefined"`。
- 比较 `NaN`（`NaN === NaN` 为 `false`）或需要区分 `+0` 与 `-0` 时，应采用 `Number.isNaN(value)` 或 `Object.is(a, b)`。

## 检查方式与覆盖边界

- **静态检查（`static`，`partial`）**：本仓已在 `eslint.config.mjs` 启用 `eqeqeq: ['error', 'smart']`，并在 `fixtures/lint/` 登记正反例夹具、`scripts/verify-fixtures.mjs` 生产配置探针及 `tests/unit/doc-examples.test.ts` 生产配置实测（精确验证 `x == null`、`typeof` 比较、同类型字面量比较均被 `smart` 放行，而普通变量宽松比较由目标键 `eqeqeq` 精确拦截）。
- **人工评审边界（`manual`）**：静态规则不会拦截 `typeof x == 'string'` 或同类型字面量 `==`，也查不出判空值域是否含 `document.all`，须评审兜底；Chromium 回归覆盖 `document.all` 与装箱字符串的实际求值。
