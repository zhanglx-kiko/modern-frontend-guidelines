---
id: FE-HTML-001
titleZh: 普通业务表单中的按钮必须明确声明操作类型
titleEn: Explicitly declare the type attribute on buttons inside ordinary business forms
summaryEn: Always declare an explicit type ("submit", "button", or "reset") on every <button> associated with an ordinary business form so non-submit actions never trigger unintended submission under HTML Auto state rules.
level: 强制
chapter: '02'
domain: HTML
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - browser
  phases:
    - authoring
    - ssr
    - client-runtime
  languages:
    - html
    - typescript
    - javascript
  languageVersion: HTML Living Standard
  browserBaseline: '所有现代浏览器（基于 WHATWG HTML 4.10.6 标准行为）；command/commandfor 与可定制 select 例外须核对目标引擎是否已实现'
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 普通业务表单提交与重置
    - 表单内清空、取消、筛选切换与展开等非提交操作
sources:
  - key: whatwg-html-button
    basis: 'WHATWG HTML 4.10.6 规定 <button> 的 type 属性缺省值与非法值均进入 Auto 状态；当 type 为 Auto、command 与 commandfor 两者均未设置（任一存在即不满足此项）且父节点不是 <select> 时，该按钮被判定为 submit button；作为 <select> 首个元素子节点时另为 inert（惰性），内容模型也只允许按钮出现在该位置。'
    boundary: '标准并未禁止省略 type，也并非所有缺失 type 的 <button> 永远都是提交按钮（例如无表单归属、设置了 command 与 commandfor 中任一项、或父节点为 <select> 时，Auto 状态不判定为 submit button）；在业务表单中显式声明 type 属于防误提交的工程强制规约。'
  - key: whatwg-html-implicit-submission
    basis: 'WHATWG HTML 4.10.22.2 定义表单默认提交按钮为文档树顺序中第一个归属于该表单（form owner）的 submit button，并规定了用户代理支持隐式提交时的触发条件、默认按钮禁用边界及无默认按钮时按阻止隐式提交字段数量判断的提交条件。'
    boundary: '隐式提交依赖用户代理支持、控件类型及默认按钮可用性，不能绝对宣称在任意表单输入框按 Enter 永远会激活第一个按钮。'
  - key: lx-engineering-policy
    basis: '在表单内强制显式声明 type 可消除按钮被移动进 <form> 或通过 form 属性关联后引发的静默提交与页面刷新缺陷。'
    boundary: '适用于表单内或通过 form 属性关联到表单的业务按钮，不强制要求脱离表单的纯 commandfor 控件违背其原生语义。'
verification:
  methods:
    - static
    - browser
    - manual
  coverage: partial
  coverageSummary: 'ESLint 选择器查 JSX 原生 button 缺 type 与 type 字面量非法（command/commandfor、spread 放行），Vue 模板由 vue/html-button-has-type、Angular 模板由 @angular-eslint/template/button-has-type、Svelte 模板由 svelte/button-has-type 查；自定义 Button 组件、纯 HTML 模板、type={变量} 的实际值查不到，表单归属与隐式提交仍靠浏览器测试和评审。'
  checkers:
    - tool: ESLint
      ruleKey: no-restricted-syntax
      configRef: eslint.config.mjs
      optionsSummary: "'error' 选择器切片（JSX 段在 .tsx 生效；command/commandfor 与 spread 放行）"
      severity: error
      requireTypeInfo: false
      targetScopes:
        - app-ts
        - react-tsx
      targetPaths:
        - examples/rule-explorer/src/controller.ts
        - examples/react-next/src/components/RuleChecklistClient.tsx
    - tool: eslint-plugin-vue
      ruleKey: vue/html-button-has-type
      configRef: eslint.config.mjs
      optionsSummary: "'error'（覆盖 fixtures/lint/**/*.vue 与 examples/vue-nuxt/**/*.vue）"
      severity: error
      requireTypeInfo: false
      targetScopes:
        - vue-sfc
      targetPaths:
        - examples/vue-nuxt/app/app.vue
    - tool: angular-eslint
      ruleKey: '@angular-eslint/template/button-has-type'
      configRef: examples/angular/eslint.config.mjs
      optionsSummary: "'error'（examples/angular 子项目配置显式启用）"
      severity: error
      requireTypeInfo: false
      targetScopes:
        - angular-ts
      targetPaths:
        - examples/angular/src/index.html
    - tool: eslint-plugin-svelte
      ruleKey: svelte/button-has-type
      configRef: examples/svelte-kit/eslint.config.mjs
      optionsSummary: "'error'（examples/svelte-kit 子项目配置显式启用）"
      severity: error
      requireTypeInfo: false
      targetScopes:
        - svelte-sfc
      targetPaths:
        - examples/svelte-kit/src/routes/+page.svelte
  fixtures:
    - fixtures/lint/compliant/fe-html-001-button-type.tsx
    - fixtures/lint/violations/fe-html-001-button-type.tsx
    - fixtures/lint/compliant/fe-html-001-button-type.vue
    - fixtures/lint/violations/fe-html-001-button-type.vue
    - fixtures/lint/compliant/fe-html-001-button-type.html
    - fixtures/lint/violations/fe-html-001-button-type.html
    - fixtures/lint/compliant/fe-html-001-button-type.svelte
    - fixtures/lint/violations/fe-html-001-button-type.svelte
  tests:
    - tests/e2e/rule-explorer.real.spec.ts
    - scripts/verify-fixtures.mjs
  manualReviewPoints:
    - 核查 <form> 内部以及通过 form 属性关联到表单的全部 <button> 是否显式声明了 type="submit"、type="button" 或 type="reset"
    - 确认“清空”“取消”“关闭”“切换筛选”等非提交动作使用 type="button"，避免按 Enter 或点击时意外提交表单
    - 核对动态渲染组件是否可能被复用在父级 <form> 内，若存在该可能则显式声明 type="button"
exceptions:
  allowed: true
  summary: '仅当按钮明确不具备表单归属或使用标准 command/commandfor 声明式命令机制且不用于表单提交时，可按标准语义豁免，但仍建议保持显式表达。'
  conditions:
    - '按钮既不在任何 <form> 后代树内，也未通过 form 属性关联表单，且组件不会嵌入表单容器'
    - '按钮显式使用 WHATWG HTML 定义的 command 与 commandfor 中任一属性（两者均缺失才可能判定为 submit button，任一存在时 Auto 状态不判定为 submit button；实际调用目标仍须按 commandfor 指向同树元素等规范要求编写）'
    - '按钮父节点为定制 <select>（Auto 状态不判定为 submit button）；仅当它同时是 <select> 的首个元素子节点时才为 inert 且符合内容模型，非首位放置属内容模型违规，不得借本例外放行'
  approvalAndVerification: '采用例外时需在组件注释或评审记录中说明按钮不会与表单关联；涉及表单内操作时须通过浏览器交互测试验证点击与键盘激活均不触发意外 submit 事件。'
relatedRules:
  - FE-A11Y-001
  - FE-UX-001
  - FE-HTML-006
keywords:
  zh:
    - 按钮类型
    - 表单提交
    - 意外提交
    - Auto状态
    - 非提交按钮
    - 按钮提交了表单
    - 点按钮却提交
    - 按钮误提交
    - 误触提交
    - 别提交表单
    - 表单交上去
    - 取消也提交
    - 清空触发提交
  en:
    - button type
    - form submit
    - accidental submission
    - auto state
    - html button
---

## 正文规定

1. 位于 `<form>` 元素内部，或通过 `form="<form-id>"` 属性与表单建立归属关系的 `<button>`，**必须显式声明合法的 `type` 属性**：
   - 执行表单提交的主动作按钮声明 `type="submit"`；
   - 执行清空条件、取消操作、切换筛选、折叠面板、重试请求等非提交动作的按钮声明 `type="button"`；
   - 仅当业务明确需要浏览器原生表单重置语义时，才声明 `type="reset"`（并评估误触风险）。
2. 会被复用到表单容器内部的可复用 UI 按钮组件（如筛选标签、清除图标按钮、密码显隐开关）在默认渲染时必须显式输出 `type="button"`，避免组件嵌入 `<form>` 后默认变为提交动作。
3. 严禁依赖浏览器对缺失或非法 `type` 属性值的隐式 `Auto` 状态推断来充当提交按钮。

## 原因与典型错误后果

根据 WHATWG HTML 标准（4.10.6 The `button` element），`<button>` 的 `type` 属性缺失或取值非法时，其默认状态为 **`Auto`**。当按钮满足以下条件时，浏览器将其视为 **submit button**：

- `type` 处于 `Submit Button` 状态；或
- `type` 处于 `Auto` 状态、`command` 与 `commandfor` 内容属性**两者均未声明**（任一存在即不满足此项）、且父节点不是 `<select>`。

**不能笼统宣称“所有缺失 `type` 的 `<button>` 永远都是 `submit`”**：如果按钮不在表单内且未关联 `form` 属性，激活它不会提交任何表单；如果按钮使用了标准 `command` 与 `commandfor` 中任一属性，或父节点为 `<select>`，其在 `Auto` 状态下也不属于提交按钮；其中仅作为 `<select>` 首个元素子节点时才是 inert（惰性），内容模型也只允许该位置，非首位放置本身违规。

然而在普通业务表单中，一旦开发者在 `<form>` 内忘记为“清空”“取消”“重试”或“筛选切换”按钮写 `type="button"`，这些按钮会落入 `Auto` -> `submit button` 路径，导致以下典型后果：

- 点击“清空条件”或“取消”意外触发表单 `submit` 事件，引发整页刷新、URL 拼接意外查询串或重复提交业务请求；
- 按 WHATWG HTML `4.10.22.2 Implicit submission`，表单的**默认按钮（default button）**是文档树顺序中第一个归属于该表单（`form owner`）的 `submit button`。在支持隐式提交的用户代理中（例如在单行文本类控件聚焦时按 `Enter` 键），若表单存在默认按钮且该按钮具备激活行为、未处于 `disabled` 状态，浏览器会向该默认按钮派发点击事件；默认按钮被禁用时不提交。若表单没有默认按钮，算法会统计该表单中阻止隐式提交的字段（blocking fields）：数量大于一个时不提交，否则从表单自身触发提交。这里不要求恰好存在一个字段，也不要求触发源必须是该字段。阻止字段包括处于 `Text`、`Search`、`URL`、`Telephone`、`Email`、`Password`、`Date`、`Month`、`Week`、`Time`、`Local Date and Time` 与 `Number` 状态的 `<input>`。因此，一旦漏写 `type="button"` 的辅助按钮在文档树中排在主提交按钮之前，它就会错误抢占表单默认按钮位置，导致用户在支持隐式提交的输入框中按 `Enter` 时触发辅助按钮而非主提交动作（不同输入控件与用户代理对隐式提交的支持行为存在差异，不能笼统宣称任意控件按 `Enter` 都会触发提交）。

## 正例

```html
<form id="rule-search-form" novalidate>
  <label for="rule-query">检索规则</label>
  <input id="rule-query" name="query" type="search" />

  <!-- 主提交动作明确声明 submit -->
  <button type="submit">检索</button>

  <!-- 清空与筛选切换属于非提交动作，必须声明 type="button" -->
  <button type="button" data-action="clear-filters">清空条件</button>
  <button type="button" data-level="强制" aria-pressed="false">强制</button>
</form>
```

## 反例

```html
<form id="rule-search-form">
  <label for="rule-query">检索规则</label>
  <input id="rule-query" name="query" type="search" />

  <!-- 违规：位于表单内且未设置 command/commandfor，缺失 type 进入 Auto 状态成为提交按钮 -->
  <button data-action="clear-filters">清空条件</button>

  <!-- 违规：非法 type 值同样回退到 Auto 状态，点击时会触发表单提交 -->
  <button type="cancel">取消</button>

  <button type="submit">检索</button>
</form>
```

## 例外与不适用条件

- 独立于任何 `<form>` 之外且未设置 `form` 属性的工具栏按钮，点击不会触发表单提交，但为了防止后续重构将其移入 `<form>` 时引入隐患，仍推荐显式写明 `type="button"`。
- 明确使用 WHATWG HTML `command` 与 `commandfor` 中任一属性的按钮，标准规定其 `Auto` 状态不作为提交按钮，可按该属性组合的原生语义编写（调用目标仍须满足 `commandfor` 等规范要求）；用之前先确认目标引擎已实现这套机制，未实现的引擎上行为不同。
- 父节点为定制 `<select>` 的 `<button>` 在 `Auto` 状态下不判定为提交按钮；仅首个元素子节点为 inert 且符合内容模型，非首位放置属内容模型违规，不能借此例外放行。可定制 select 同样先核对目标引擎支持情况。

## 检查方式与覆盖边界

- **真实浏览器验证（`browser`）**：`tests/e2e/rule-explorer.real.spec.ts` 在真实 Chromium 中监听表单 `submit` 事件，验证点击和键盘触发 `Rule Explorer` 表单中的等级筛选与清空按钮不会导致意外表单提交。
  将外置的“导出”按钮移到表单前，先看实际 `button.form`，再用回车验证默认动作。若导出并非提交，不应抢占“查询”的默认提交位置。监听 `submit` 时检查 `event.submitter`，不要只看页面是否跳转。

- **静态检查切片（`static`，`partial`）**：JSX 原生 `button` 缺 `type`、或 `type` 字面量非法，由 `eslint.config.mjs` 的 `no-restricted-syntax` 选择器拦截（`command`/`commandfor` 与 spread 放行）；Vue 模板由 `vue/html-button-has-type`、Angular 模板由 `@angular-eslint/template/button-has-type`、Svelte 模板由 `svelte/button-has-type` 查，正反例夹具在 `fixtures/lint/`。
- **人工评审边界（`manual`）**：自定义 Button 组件、纯 HTML 模板、`type={变量}` 的实际值查不到，表单归属关系仍需代码审查核对。
