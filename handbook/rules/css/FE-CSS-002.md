---
id: FE-CSS-002
titleZh: 禁止简写属性覆盖同块长写属性
titleEn: Disallow shorthand properties overriding longhand properties in the same block
summaryEn: Prevent CSS shorthand declarations from silently resetting earlier longhand declarations in the same block. Responsive reflow at 320 CSS pixels is governed by FE-A11Y-003.
level: 强制
chapter: '03'
domain: CSS
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - browser
  phases:
    - authoring
    - build
    - client-runtime
  languages:
    - css
  languageVersion: CSS Cascading and Inheritance Level 5
  browserBaseline: '所有现代浏览器'
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 普通 CSS 声明块简写与长写属性顺序编排
sources:
  - key: w3c-css-cascade-5
    basis: 'W3C CSS Cascading and Inheritance Level 5 规定：简写属性（shorthand）会展开并重置其涵盖的全部长写子属性（未显式给出的子属性恢复初始值），同块中后写且优先级相同的简写会按源码顺序覆盖此前声明的相关长写。'
    boundary: 'CSS 语法层面并不禁止在长写之后书写简写属性；禁止同块简写覆盖前序长写属于工程防误覆盖规范，不得把该约定误述为 CSS 语法错误。'
  - key: stylelint-no-shorthand-overrides
    basis: 'Stylelint 18.2.0 的 declaration-block-no-shorthand-property-overrides 规则可在普通声明块中识别后写简写（如 padding、margin、background、border）覆盖同块前写长写（如 padding-left、background-color）的问题。'
    boundary: '该工具规则仅检查同一声明块内的直接覆盖，无法检测跨选择器、跨媒体查询或经预处理器动态混入后的级联覆盖。'
verification:
  methods:
    - static
    - manual
  coverage: partial
  coverageSummary: 'Stylelint 18.2.0 的 declaration-block-no-shorthand-property-overrides（static）自动拦截同块内后写简写覆盖前写长写，已绑定正反例夹具与生产 CSS 探针；跨选择器、跨媒体查询的级联覆盖须结合人工评审补充核验（manual）。320px 重排实测见 FE-A11Y-003。'
  checkers:
    - tool: Stylelint
      ruleKey: declaration-block-no-shorthand-property-overrides
      configRef: stylelint.config.mjs
      optionsSummary: 'true（禁止同块后写简写覆盖前写长写属性，覆盖生产 CSS 与合规夹具）'
      severity: error
      requireTypeInfo: false
      targetScopes:
        - app-css
      targetPaths:
        - examples/rule-explorer/src/styles.css
  fixtures:
    - fixtures/lint/compliant/fe-css-002-no-shorthand-override.css
    - fixtures/lint/violations/fe-css-002-shorthand-override.css
  tests:
    - scripts/verify-fixtures.mjs
  manualReviewPoints:
    - 核查同一声明块内是否存在先写长写属性（如 padding-left、background-color、border-top）再写对应简写属性（padding、background、border）的静默覆盖
exceptions:
  allowed: true
  summary: '简写在前、长写在后的精准微调顺序完全合规。'
  conditions:
    - '在同一声明块内先声明简写属性初始化基准值，再于其后使用长写属性覆写单个方向或子项（例如先 padding: 1rem; 后 padding-inline-start: 1.5rem;）属于规范写法，不违反本条'
  approvalAndVerification: '评审时核对声明块顺序与 Stylelint 探针结果；跨选择器覆盖须人工确认层叠顺序。'
relatedRules:
  - FE-CSS-001
  - FE-A11Y-003
  - FE-CSS-004
  - FE-CSS-007
keywords:
  zh:
    - 简写覆盖长写
    - 声明顺序
    - 简写重置
  en:
    - shorthand override
    - declaration order
    - shorthand reset
---

## 正文规定

320px 响应式重排见主条 `FE-A11Y-003`，本条只管声明块内的简写覆盖。

1. **禁止同块简写覆盖长写**：在同一个 CSS 声明块中，**严禁在长写属性之后书写涵盖该长写的简写属性**（例如先写 `padding-left` / `background-color` / `border-top-width`，后写 `padding` / `background` / `border`）。如需统一设定基准值并微调单项，**必须将简写属性写在前面、长写属性写在后面**。

## 原因与典型错误后果

根据 W3C CSS Cascading and Inheritance Level 5，简写属性并不是“仅更新提到的那一项”，而是会一次性展开其包含的**全部长写子属性**，把未列出的子属性重置为规范初始值：

- 开发者先写 `background-color: #f6f8fa;`，随后追加 `background: url('/grid.svg') no-repeat;`，后写的 `background` 简写会把 `background-color` 静默重置为 `transparent`；
- 先写 `padding-left: 1.5rem;` 再写 `padding: 0.75rem;`，左侧留白直接失效，且因为不是语法错误，排障极耗时间。

## 正例

```css
/* 合规：简写属性在前初始化基准，长写属性在后精准微调，无静默覆盖 */
.rule-detail-card {
  padding: 1rem;
  padding-inline-start: 1.25rem;
  background: #ffffff;
  background-clip: padding-box;
  border: 1px solid #d0d7de;
  border-top-width: 3px;
}
```

## 反例

```css
/* 违规：后写 padding 与 background 简写，静默覆盖前面的 padding-left 与 background-color */
.rule-detail-card-bad {
  padding-left: 1.5rem;
  padding: 1rem;
  background-color: #f6f8fa;
  background: url('/pattern.svg') no-repeat;
}
```

## 例外与不适用条件

- 简写在前、长写在后的声明顺序（例如先 `margin: 0;` 后 `margin-block-end: 1rem;`）符合层叠预期，完全合法。

## 检查方式与覆盖边界

- **静态检查（`static`）**：本仓在 `stylelint.config.mjs` 启用 `declaration-block-no-shorthand-property-overrides: true`，并通过 `fixtures/lint/` 正反例夹具与 `scripts/verify-fixtures.mjs` 生产样式路径探针持续验证。
- **人工评审边界（`manual`）**：静态规则仅能拦截同一声明块内的简写覆盖，跨选择器、跨媒体查询的层叠冲突仍须由人工评审补充核验。
