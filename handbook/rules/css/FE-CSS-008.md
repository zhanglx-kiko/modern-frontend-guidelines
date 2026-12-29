---
id: FE-CSS-008
titleZh: 用级联层管理层叠顺序，避免滥用 !important 与深层选择器
titleEn: Order the cascade with cascade layers; avoid !important abuse and deeply nested selectors
summaryEn: Order cascade layers separately from selector scoping, and avoid escalating specificity with !important or fragile deeply nested selectors.
level: 推荐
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
  languageVersion: CSS Cascade Level 5
  browserBaseline: '所有现代浏览器（采用 @layer 时核对目标浏览器基线）'
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 组件库样式隔离、级联优先级治理与可维护 CSS 架构
sources:
  - key: w3c-css-cascade-5
    basis: 'W3C CSS Cascading and Inheritance Level 5 定义了来源、!important、级联层（@layer）、选择器特异度与源码顺序的层叠裁决顺序，说明 !important 会反转正常层叠优先级、高特异度选择器会锁定覆盖成本。'
    boundary: '规范说明了层叠裁决机制本身，并未禁止书写高特异度选择器或 !important；限制两者滥用属于凌霄版工程治理推荐规范。'
  - key: lx-engineering-policy
    basis: '凌霄版推荐通过 @layer 管理级联优先级，并将选择器保持扁平低特异度，以消除“!important 军备竞赛”与 DOM 耦合脆弱性。'
    boundary: '本条为【推荐】级样式架构规范；语义令牌与作用域隔离见 FE-CSS-003。'
verification:
  methods:
    - static
    - manual
  coverage: partial
  coverageSummary: 'Stylelint 三键以 warning 提醒：declaration-no-important 查 !important、selector-max-compound-selectors 上限 3 层复合、selector-max-id 禁 #id 选择器；合法豁免（如 [hidden] 兜底）须带理由 stylelint-disable 登记，warning 靠评审确认不拦 CI。@layer 顺序与覆盖合理性仍靠评审与主题切换实测。'
  checkers:
    - tool: Stylelint
      ruleKey: declaration-no-important
      configRef: stylelint.config.mjs
      optionsSummary: "[true, { severity: 'warning' }]（warning 不拦 CI，豁免带理由 stylelint-disable 登记）"
      severity: warn
      requireTypeInfo: false
      targetScopes:
        - app-css
      targetPaths:
        - examples/rule-explorer/src/styles.css
    - tool: Stylelint
      ruleKey: selector-max-compound-selectors
      configRef: stylelint.config.mjs
      optionsSummary: "[3, { severity: 'warning' }]（常规不超过 3 层复合嵌套）"
      severity: warn
      requireTypeInfo: false
      targetScopes:
        - app-css
      targetPaths:
        - examples/rule-explorer/src/styles.css
    - tool: Stylelint
      ruleKey: selector-max-id
      configRef: stylelint.config.mjs
      optionsSummary: "[0, { severity: 'warning' }]（不用 #id 写样式）"
      severity: warn
      requireTypeInfo: false
      targetScopes:
        - app-css
      targetPaths:
        - examples/rule-explorer/src/styles.css
  fixtures:
    - fixtures/lint/compliant/fe-css-008-no-important.css
    - fixtures/lint/violations/fe-css-008-no-important.css
    - fixtures/lint/compliant/fe-css-008-compound-selectors.css
    - fixtures/lint/violations/fe-css-008-compound-selectors.css
    - fixtures/lint/compliant/fe-css-008-id-selector.css
    - fixtures/lint/violations/fe-css-008-id-selector.css
  tests:
    - scripts/verify-fixtures.mjs
  manualReviewPoints:
    - 核查新增的 !important 是否属于无障碍兜底、工具状态类或第三方内联覆盖的明确豁免并附带注释，杜绝通过 !important 解决自家选择器权重冲突
    - '核查选择器是否保持扁平（常规不超过 3 层复合嵌套、避免用 #id 选择器写样式），不与具体深层 DOM 标签结构强绑定'
    - 核查 @layer 顺序是否与预期层叠一致，未把层名当作选择器命名空间
exceptions:
  allowed: true
  summary: '无障碍强制降级规则、单职责状态工具类以及隔离覆盖第三方遗留组件内联 style 时，允许有限度使用 !important 并注明原因与边界。'
  conditions:
    - '无障碍兜底样式（如 @media (prefers-reduced-motion: reduce) 中关闭长动画、.sr-only 屏幕阅读器隐藏类）或原子状态属性（如 [hidden]:not([hidden="until-found" i]) { display: none !important; }，排除 until-found 以免破坏页内查找）允许使用 !important'
    - '确需覆盖无法改造源码的第三方组件内联 style 属性时，允许在独立隔离的适配样式文件中局部使用 !important，并注释标明第三方包名、版本与移除条件'
    - '基础排版文章区域（如渲染 Markdown 正文的 .prose 容器）允许按受控父级类限定直接子元素排版标签（如 .prose h3、.prose pre），但不应写多层链式深嵌套'
  approvalAndVerification: '评审任何新增 !important 时须确认是否存在降低既有选择器特异度或调整 @layer 顺序的更优解法，并在浅色/暗色或高对比度主题下验证视觉一致性。'
relatedRules:
  - FE-CSS-003
  - FE-CSS-001
  - FE-CSS-002
  - FE-CSS-005
  - FE-A11Y-009
keywords:
  zh:
    - 禁止滥用important
    - 选择器特异度
    - 级联层
    - 深层选择器
  en:
    - css specificity
    - important abuse
    - cascade layers
    - deep selectors
---

## 正文规定

1. **用级联层排定层叠顺序**：
   - `@layer` 排定级联优先级，不会缩小选择器的匹配范围。例如在 `@layer orders` 中写 `button { ... }` 仍会命中订单区外的按钮。把层名当作命名空间会污染其他页面；选择器作用域隔离见 `FE-CSS-003`。
2. **避免滥用 `!important` 与高耦合深层选择器**：
   - 不要靠添加 `!important` 掩盖自家样式表内部的选择器权重冲突；遇到样式覆盖失败时，应优先降低选择器特异度或理顺层叠顺序（而非不断加高权重）；
   - 选择器优先用扁平语义类名（常规复合层级不超过 3 层），**避免使用 `#id` 选择器编写外观样式**，也避免书写依赖具体 DOM 嵌套路径的长链路选择器（如 `.page .sidebar div > ul li a span`）。

## 原因与典型错误后果

依照 W3C CSS Cascading and Inheritance Level 5，层叠裁决中 `!important` 与高特异度选择器会破坏“源码后写覆盖前写”的直觉预期：

- **`!important` 军备竞赛**：一处为了图省事加入 `!important`，后续普通声明即使提高特异度也可能无法覆盖它。重要声明在级联层之间优先级反转，不能简单靠把覆盖规则移到最后一层解决；
- **深层 DOM 耦合脆断**：形如 `#app .panel > div > ul > li > button` 的选择器将样式死死绑定在某一代 HTML 结构上，一旦为了无障碍或布局微调增删一层包裹 `<div>`，样式即刻大面积失效。

## 正例

```css
/* 级联层排定顺序，扁平类选择器低特异度易于覆写 */
@layer base, components, utilities;

@layer components {
  .rule-card {
    padding: var(--space-md, 1rem);
    border-radius: var(--radius-md, 0.5rem);
    background-color: var(--color-surface);
    color: var(--color-text-primary);
  }

  .rule-card--selected {
    background-color: var(--color-surface-muted);
  }
}
```

## 反例

```css
/* 违规一：使用 #id 与 7 个复合选择器、6 层组合关系构成的 DOM 链式选择器，特异度极高且严重耦合 HTML 结构 */
#rule-explorer-root .layout-body > aside > ul > li > button span {
  color: #1f2328 !important;
  background-color: #ffffff !important;
}

/* 违规二：直接覆盖全局裸标签并滥用 !important，污染无关页面组件 */
button {
  padding: 12px !important;
  border-radius: 4px !important;
}
```

## 例外与不适用条件

- 无障碍兜底样式（如 `@media (prefers-reduced-motion: reduce)` 关闭非必要长动画、`.sr-only` 类）以及标准状态隐藏工具类（如 `[hidden]:not([hidden="until-found" i]) { display: none !important; }`）允许审慎使用 `!important` 并配简短意图注释。选择器里排除 `until-found` 不能省：它靠 UA 的 `content-visibility: hidden` 让页内查找还能找到内容，作者层一条 `display: none !important` 会把这个能力打掉。
- 无法修改源码的第三方遗留 UI 库若直接输出了内联 `style` 属性，允许在独立命名的第三方覆写文件内局部使用 `!important` 并在注释中标明目标包与版本。
- 基础排版文章区域（如渲染 Markdown 正文的 `.prose` 容器）允许在受控父级类下限定后代排版标签（如 `.prose h3`、`.prose pre`），但不应写多层链式深嵌套——正文标签没法逐个加类，这是给它的口子，不是放开深层选择器。
- 若使用 `@layer` 组织全局层叠顺序，需先按项目浏览器兼容基线确认目标引擎支持情况，避免在老旧受支持浏览器中丢失整段样式。

## 检查方式与覆盖边界

- **静态检查切片（`static`，`partial`，`warning`）**：Stylelint `declaration-no-important`、`selector-max-compound-selectors`（上限 3）、`selector-max-id`（禁 `#id`）以 `warning` 提醒，正反例夹具在 `fixtures/lint/`；warning 不拦 CI，合法豁免（如 `[hidden]` 兜底）须带理由 `stylelint-disable` 登记，覆盖是否合理仍靠评审判断。
- **验证建议**：在代码评审中重点核查新增 `!important` 的豁免理由与选择器层级，并在不同主题/高对比度模式下实测组件样式表现。
