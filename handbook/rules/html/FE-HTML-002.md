---
id: FE-HTML-002
titleZh: 交互控件优先使用原生语义标签，并给出可编程名称、角色与真实状态
titleEn: Prefer native semantic interactive elements with programmatic names, roles and true states
summaryEn: Use native <button>, <a href>, and form controls instead of clickable <div>/<span> pseudo-buttons. Give input controls a programmatic name, preferably an associated <label>; keep visible text at the start of the accessible name (Label in Name), name icon-only buttons, add the object in repeated rows, and expose true selected/expanded/invalid states.
level: 强制
chapter: '02'
domain: HTML
status: active
introducedIn: '0.1.0'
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
  browserBaseline: '所有现代浏览器（基于 WHATWG HTML 4.10.4 与 W3C WCAG 2.2 基础语义）'
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 页面动作触发、工具栏按钮与链接跳转控件
    - 搜索栏、筛选表单、登录与设置页表单输入控件
sources:
  - key: whatwg-html-forms-label
    basis: 'WHATWG HTML Living Standard 4.10.4（The label element）定义 <label> 通过 for/id 显式关联或直接包裹表单控件，标签激活的具体效果取决于平台。'
    boundary: 'HTML 标准允许在无合适原生控件时使用 ARIA 扩展自定义元素语义，但普通点击动作与标准表单输入必须优先采用原生语义元素，不得以裸 <div>/<span> 拼装伪控件替代。'
  - key: w3c-wcag22
    basis: '本条仅引用 W3C WCAG 2.2 的 2.1.1 Keyboard、2.4.7 Focus Visible、4.1.2 Name, Role, Value、2.5.3 Label in Name，以及标签关联对应的 1.3.1 Info and Relationships、3.3.2 Labels or Instructions；登记表 section 中其余准则不构成本条依据。上述准则要求交互功能可完全通过键盘操作并具备可编程判定的名称与角色；为输入控件提供关联 <label> 且采用原生交互标签是满足键盘可用与辅助技术识别的最可靠基础路径。'
    boundary: '采用原生语义标签与关联 <label> 是可访问性的必要基础，但不等同于通过完整 WCAG 2.2 或真实读屏器验收；复杂复合控件仍需额外遵循 WAI-ARIA APG 模式并做实测验证。'
verification:
  methods:
    - static
    - browser
    - manual
  coverage: partial
  coverageSummary: '选择器查 href="#" / href="" 占位、无 href 的 a 挂 onClick、div/span 挂 onClick 无 role 充当按钮（带 role 的写法放行给评审判键盘路径），Angular 模板由 click-events-have-key-events 查 click 无键盘事件；label 关联、图标按钮无障碍名查不到，仍靠浏览器测试与评审。'
  checkers:
    - tool: ESLint
      ruleKey: no-restricted-syntax
      configRef: eslint.config.mjs
      optionsSummary: "'error' 选择器切片（诊断消息带规则 ID；带 spread 的元素放行）"
      severity: error
      requireTypeInfo: false
      targetScopes:
        - app-ts
        - react-tsx
      targetPaths:
        - examples/rule-explorer/src/controller.ts
        - examples/react-next/src/components/RuleChecklistClient.tsx
    - tool: angular-eslint
      ruleKey: '@angular-eslint/template/click-events-have-key-events'
      configRef: examples/angular/eslint.config.mjs
      optionsSummary: "'error'（examples/angular 子项目配置，templateAccessibility 内显式登记）"
      severity: error
      requireTypeInfo: false
      targetScopes:
        - angular-ts
      targetPaths:
        - examples/angular/src/index.html
  fixtures:
    - fixtures/lint/compliant/fe-html-002-anchor.tsx
    - fixtures/lint/violations/fe-html-002-anchor.tsx
    - fixtures/lint/compliant/fe-html-002-div-onclick.tsx
    - fixtures/lint/violations/fe-html-002-div-onclick.tsx
    - fixtures/lint/compliant/fe-html-002-click-key-events.html
    - fixtures/lint/violations/fe-html-002-click-key-events.html
  tests:
    - tests/e2e/rule-explorer.real.spec.ts
    - scripts/verify-fixtures.mjs
  manualReviewPoints:
    - 核查模板与 JSX 中是否存在绑定 click 事件的 <div>、<span> 或 <p> 伪按钮，改为原生 <button type="button|submit"> 或 <a href>
    - 核查每个需用户输入的 <input>、<select>、<textarea> 是否有可编程名称、优先关联 <label>（for/id 一一对应且同一树中 id 唯一，或显式包裹），未仅用 placeholder 充当标签；type=hidden 不标注，submit/button/reset/image 不加 label、名称来自 value/alt
    - 核查纯图标按钮（如关闭、清除、复制图标）是否提供了可编程无障碍名称（aria-label 或视觉隐藏文本）
    - 核查页面跳转与页内动作语义是否清晰分离（带目标 URL 的导航用 <a href>，页内操作用 <button>）
    - 核查有可见文字的控件可访问名称是否包含可见文字且以其开头（Label in Name），重复行名称是否补充对象，装饰图标是否 aria-hidden 不重复朗读
    - 核查选中、展开、无效等状态是否以原生属性或 ARIA 状态真实暴露，而非只改样式类名
exceptions:
  allowed: true
  summary: '原生 HTML 尚未提供等价语义的复杂复合控件允许采用自定义容器配合完整 WAI-ARIA APG 键盘与角色实现；紧邻明确上下文的极简输入允许使用视觉隐藏标签，但禁止缺失可编程无障碍名称。'
  conditions:
    - '构建原生 HTML 尚无对应语义的复合小部件（如 TreeGrid、多选 Combobox、富文本工具栏）时，须完整实现对应 WAI-ARIA APG 的 role、tabindex、方向键/Enter/Space 交互与状态属性，并补充真实浏览器键盘测试'
    - '受限于紧凑表头或单输入搜索栏设计无法额外渲染可见独立标签行时，须使用视觉隐藏（.sr-only）的 <label for="..."> 或通过 aria-labelledby 指向既有可见标题/按钮文本，不得仅留 placeholder'
  approvalAndVerification: '采用自定义交互控件或视觉隐藏标签时，须在代码评审说明理由，并通过 Playwright 键盘流（Tab/Space/Enter）与 getByRole/getByLabel 定位断言验证可用性。'
relatedRules:
  - FE-HTML-001
  - FE-A11Y-001
  - FE-UX-002
  - FE-HTML-005
  - FE-CMP-003
  - FE-A11Y-006
keywords:
  zh:
    - 语义化HTML
    - 原生按钮
    - 表单label
    - 重复ID
    - 标签关联错误
    - 伪按钮
    - 可访问名称
    - placeholder陷阱
    - Label in Name
    - 图标按钮名称
    - 状态暴露
  en:
    - semantic html
    - native button
    - form label
    - duplicate id
    - div button antipattern
    - accessible name
    - placeholder
    - label in name
    - icon button name
    - aria-expanded
---

## 正文规定

1. **交互控件优先采用原生语义元素，禁止使用无语义 `<div>`/`<span>` 充当伪按钮或伪链接**：
   - 执行页内状态变更、提交、弹窗开关、筛选切换或复制等**动作**，必须使用原生 `<button>`（并在表单上下文中按 `FE-HTML-001` 显式声明 `type`）；
   - 执行跳转到目标 URL、锚点定位或支持右键“在新标签页打开”的**导航**，必须使用带合法 `href` 的 `<a href="...">`，不得使用 `<a href="#">` 或无 `href` 的 `<a>` 充当按钮；
   - 选择、输入、开关等表单交互优先使用原生 `<input>`、`<select>`、`<textarea>` 及 `<fieldset>`/`<legend>` 组合。
2. **需用户输入的表单控件必须有可编程名称，优先与 `<label>` 建立关联**（`type="hidden"` 不可标注、不要硬加 label；`submit`/`button`/`reset`/`image` 不加 label，名称来自 `value`/`alt`）：
   - 优先使用显式关联（`<label for="field-id">` 搭配同一树中唯一 `id="field-id"`）或隐式包裹（`<label>字段名 <input ... /></label>`）；紧凑场景可用 `aria-labelledby` 指向既有可见文本作为等价名称，但别拿它绕开本可写的 label；
   - 同一组件在页面中多次渲染（例如多行列表表单或微前端/SSR 复数实例）时，必须生成唯一 `id`（如框架 `useId` 或作用域前缀），防止 `for`/`id` 冲突导致点击第二行标签却聚焦第一行输入框；
   - **禁止仅使用 `placeholder` 替代 label 或可编程名称**；纯图标按钮必须提供可编程无障碍名称（如 `aria-label` 或视觉隐藏 `.sr-only` 文本）。

3. **控件要有可编程识别的名称、角色和真实状态**：
   - 优先用可见标签命名。有可见文字标签时，让可访问名称包含这段文字且最好以可见文字开头（WCAG 2.5.3 Label in Name），便于语音操作按所见名称匹配；不要出现按钮写着“下载”、`aria-label` 却是“获取附件”的错位；
   - 重复行可在名称中补充对象（如“下载订单 A17 的发票”），纯图标按钮要有说明用途的名称，装饰图标用 `aria-hidden="true"` 不应重复朗读；
   - 选中、展开、无效等状态按实际控件以原生属性（`checked`、`disabled`、`aria-expanded`、`aria-invalid`、`aria-selected` 等）真实暴露，复合控件的模式细节见 `FE-A11Y-004`、`FE-A11Y-005`、`FE-A11Y-008`；状态不只靠颜色区分与对比度见 `FE-A11Y-006`。

**先检查渲染结果。** `for` 按同一树中首个匹配 `id` 的元素解析。若首个匹配是普通 `div`，后面同名的输入框也不会被关联。列表中每行都写“编辑”会让读者难以判断对象。保留可见动作词，用行标题补足名称，例如“编辑 4 月报表”。多实例输入框要各有唯一的 `id`，不要让第二行的 `label` 指向首行。

## 原因与典型错误后果

原生 `<button>`、`<a href>` 与 `<label>` 在浏览器引擎和辅助技术中拥有开箱即用的完整交互协议，而手工用 `<div>` 模拟极易遗漏关键行为：

- **键盘用户完全无法操作**：`<div onclick="...">` 默认既不在 `Tab` 焦点序列中，也不响应 `Enter`/`Space` 激活，更不支持 `disabled` 属性阻止激活，直接违反 WCAG 2.2 SC 2.1.1；
- **辅助技术角色与名称缺失**：读屏器与语音控制软件无法把裸 `<div>` 识别为可点击按钮，也无法向视障用户播报无关联 `<label>` 的输入框用途；
- **点击热区退化**：依据 WHATWG HTML 4.10.4，关联 `<label>` 后浏览器可按平台惯例聚焦输入框或切换复选框/单选框；缺少关联时，移动端和精细运动障碍用户被迫精确瞄准微小的勾选框；
- **`placeholder` 不可替代标签**：用户输入首个字符后 `placeholder` 立即消失，导致校对时忘记字段含义，且默认对比度往往不足。

## 正例

```html
<form id="member-filter-form" novalidate>
  <div class="field-group">
    <label for="member-keyword">成员姓名或邮箱</label>
    <!-- 筛选关键词不是登录字段，关闭自动填充，避免浏览器往里填账号 -->
    <input
      id="member-keyword"
      name="keyword"
      type="search"
      placeholder="例如：zhang@example.com"
      autocomplete="off"
    />
  </div>

  <fieldset>
    <legend>成员状态</legend>
    <label>
      <input type="checkbox" name="onlyActive" value="1" />
      仅显示在职成员
    </label>
  </fieldset>

  <div class="action-bar">
    <!-- 页内操作使用原生 button 并明确声明 type -->
    <button type="submit">应用筛选</button>
    <button type="button" data-action="reset">重置条件</button>
    <button type="button" aria-label="导出当前筛选结果">
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16">
        <path
          d="M8 2v8m0 0L5 7m3 3 3-3M3 13h10"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
        />
      </svg>
    </button>

    <!-- 可见文字在名称开头，重复行补充对象，装饰图标不重复朗读 -->
    <button type="button" aria-label="下载订单 A17 的发票">
      <span aria-hidden="true">↓</span> 下载
    </button>

    <!-- 页面跳转使用带真实 URL 的原生链接 -->
    <a href="/docs/member-roles">查看权限说明</a>
  </div>
</form>
```

## 反例

```html
<div class="bad-filter-form">
  <!-- 违规一：仅用 placeholder 充当标签，无关联 <label>，输入后语义消失 -->
  <input type="text" placeholder="请输入成员姓名或邮箱" />

  <!-- 违规二：用裸 div/span 绑定点击充当按钮与导航，无法 Tab 聚焦且无按钮/链接语义 -->
  <div class="btn-primary" onclick="submitFilter()">应用筛选</div>
  <span class="btn-link" onclick="location.href='/docs/member-roles'">查看权限说明</span>

  <!-- 违规三：可见文字与可访问名称错位，语音操作按所见名称匹配不到 -->
  <button type="button" aria-label="获取附件">下载</button>

  <!-- 违规四：纯图标按钮未提供无障碍名称，且误用 <a href="#"> 充当重置动作 -->
  <a href="#" onclick="resetFilter(); return false;">
    <svg width="16" height="16" viewBox="0 0 16 16"></svg>
  </a>
</div>
```

## 例外与不适用条件

- 当需求确实需要原生 HTML 尚未覆盖的复合交互控件（如多列 TreeGrid、支持异步检索的自定义 Combobox）时，可在严格遵循 WAI-ARIA APG 键盘与角色规范并补充真实浏览器键盘测试的前提下使用非原生容器。
- 在极紧凑工具栏或表格单元格内，若界面上下文已由表头或紧邻标题清晰标示输入框用途，允许使用 `.sr-only` 视觉隐藏 `<label>` 或 `aria-labelledby` 关联既有可见文本，但仍禁止缺失可编程无障碍名称。

## 检查方式与覆盖边界

复制两行并交换顺序。点第二行标签只应聚焦该行输入，键盘激活该行动作只改变对应记录。检查可访问名称是否同时交代动作和对象。

- **真实浏览器测试（`browser`）**：`tests/e2e/rule-explorer.real.spec.ts` 在真实 Chromium 中使用 `page.getByLabel('检索规则（中文、英文或规则编号）')` 校验搜索框 `<label>` 关联，并通过自然 `Tab` 键序及 `Space`/`Enter` 激活校验 `Rule Explorer` 样板中原生 `<button>` 的可聚焦与可操作性。
- **静态检查切片（`static`，`partial`）**：`href="#"` / `href=""` 占位、无 `href` 的 `a` 挂 `onClick` 充当按钮，由选择器拦截，正反例夹具在 `fixtures/lint/`。
- **人工评审边界（`manual`）**：带 `role` 的 `div` 伪按钮键盘路径、label 关联查不到（无 `role` 的 `div`/`span` 挂 `onClick` 已由选择器拦截，Angular 模板 click 无键盘事件由 `click-events-have-key-events` 查），且样板 E2E 仅覆盖 `Rule Explorer` 页面；业务项目中的多实例 `id` 唯一性、纯图标按钮命名、复合 ARIA 控件与真实读屏器体验（NVDA / VoiceOver / JAWS，本仓未实测）须由代码评审与专项无障碍测试覆盖。
