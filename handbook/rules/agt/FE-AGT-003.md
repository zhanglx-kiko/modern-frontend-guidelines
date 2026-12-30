---
id: FE-AGT-003
titleZh: AI 生成前端界面必须补全真实交互、完整五态、键盘可用性与去装饰化文案
titleEn: AI-generated UI must deliver real interactions, all five UI states, keyboard accessibility, and functional copy
summaryEn: 'Require AI-generated frontend interfaces to wire genuine event handlers and state transitions, implement loading/normal/empty/error/recovery states, ensure keyboard accessibility and focus continuity, strip decorative filler copy, and forbid dead buttons or fake saves.'
level: 强制
chapter: '19'
domain: AGT
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - browser
  phases:
    - authoring
    - client-runtime
    - delivery
  languages:
    - html
    - css
    - javascript
    - typescript
  frameworks: []
  metaFrameworks: []
  scenarios:
    - AI Coding Agent 生成或改造表单、列表、检索面板、配置页与弹窗界面
    - 拦截“表面完整但点击无效”的空壳 UI、虚假保存提示与堆砌式装饰文案
sources:
  - key: w3c-wcag22
    basis: 'W3C WCAG 2.2 成功准则 2.1.1（Keyboard）、2.1.2（No Keyboard Trap）、2.4.7（Focus Visible）与 4.1.3（Status Messages）要求界面交互功能支持键盘操作、无键盘陷阱、具备可见焦点并能向辅助技术暴露状态消息。'
    boundary: 'WCAG 2.2 界定核心无障碍标准要求；针对 AI 生成界面的五态齐全、禁止无动作死按钮与虚假保存、以及去装饰化功能文案规范属于凌霄版自主工程强制条款。'
  - key: w3c-aria-apg-button
    basis: 'W3C WAI-ARIA APG Button 模式明确按钮需支持 Enter 与 Space 键盘激活，并在上下文变化或动态控件移除后合理归置焦点，避免焦点跌落至页面空白处。'
    boundary: 'APG 是官方交互模式参考指南而非规范标准本身，聚焦按钮按键与焦点管理，不涵盖业务状态机五态建模与文案精简准则。'
  - key: lx-engineering-policy
    basis: '凌霄版 AI 界面交付质量红线：要求 AI 输出的界面全部控件真实可用、数据视图覆盖加载/正常/空态/失败/恢复五态、基础键盘可访问且文案克制直指任务，杜绝空壳交互与虚假保存。'
    boundary: '本条适用于可交付生产或功能验收的交互界面；经用户明确要求仅输出不可交互的低保真视觉草图时，必须显式标注为静态原型且不得冒充完整功能。'
verification:
  methods:
    - static
    - browser
    - manual
  coverage: partial
  coverageSummary: '应用源码选择器查 JSX 事件处理函数为空、或只打 console 的死按钮切片，测试块关闭这两个选择器；五态齐不齐、假保存、文案质量查不到，仍靠浏览器测试与评审。'
  checkers:
    - tool: ESLint
      ruleKey: no-restricted-syntax
      configRef: eslint.config.mjs
      optionsSummary: "'error' 应用源码中的 JSX 箭头函数事件处理器，测试块除外（诊断消息带规则 ID）"
      severity: error
      requireTypeInfo: false
      targetScopes:
        - app-ts
        - react-tsx
      targetPaths:
        - examples/rule-explorer/src/controller.ts
        - examples/react-next/src/components/RuleChecklistClient.tsx
  fixtures:
    - fixtures/lint/compliant/fe-agt-003-real-handler.tsx
    - fixtures/lint/violations/fe-agt-003-dead-button.tsx
  tests:
    - tests/e2e/handbook-examples.spec.ts
    - scripts/verify-fixtures.mjs
  manualReviewPoints:
    - '切断数据源后不得自动切换成未标注的样本，记录数据来源、验证范围和未接入部分'
    - '逐一验证界面上每一个可见按钮、筛选、提交、清空与关闭控件均绑定真实处理逻辑，不存在空回调、仅 console.log 或点击无反应的“死按钮”'
    - '核对保存/提交/删除等写操作严格等待真实请求或持久化成功后才提示成功，禁止用 setTimeout、硬编码 Toast 或静态布尔切换伪造“保存成功”'
    - '核对数据驱动视图完整实现加载中、正常展示、空结果、请求失败与恢复入口（重试或重置条件）五种状态，且不将请求失败混写成“暂无数据”'
    - '核对交互控件优先采用原生语义元素（button/a/label/input），可通过 Tab、Enter、Space 完成核心操作且焦点清晰可见；界面文案仅服务任务、状态与错误恢复，无空洞宣传语或重复装饰说明'
exceptions:
  allowed: true
  summary: '纯静态只读信息页无需硬凑异步态；若需求方明确仅要求低保真静态布局草图，须显著声明其非可交互交付物，任何正式功能交付均严禁出现死按钮或虚假保存。'
  conditions:
    - '纯静态文档或介绍页（不包含任何异步请求、筛选查询或表单写操作）可不强行构造加载态、空态与重试按钮'
    - '用户明确要求先输出纯视觉布局草图确认排版时，须在交付说明与页面显眼处标注“静态草图，尚未绑定真实交互与接口”，且进入开发验收前必须补全完整交互与五态'
  approvalAndVerification: '在交付报告中如实披露静态边界或尚未接入真实后端的部分（遵循 FE-AGT-001），正式功能合并前须在真实浏览器中逐一点击并键盘走查全部控件与五态分支。'
relatedRules:
  - FE-AGT-004
  - FE-AGT-005
  - FE-AGT-001
  - FE-AGT-002
  - FE-UX-001
  - FE-UX-002
  - FE-A11Y-001
keywords:
  zh:
    - AI生成界面
    - 完整五态
    - 禁止死按钮
    - 禁止虚假保存
    - 键盘可访问性
    - 去装饰化文案
  en:
    - ai generated ui
    - five ui states
    - no dead buttons
    - no fake save
    - keyboard operability
    - concise ui copy
---

## 正文规定

AI Coding Agent 生成、补全或改版前端用户界面时，必须交付**真实可运行、状态齐全、键盘可达且文案克制**的完整实现：

1. **禁止无动作按钮与虚假保存**：
   - 界面上呈现的每一个按钮、表单提交、筛选器、重置与关闭控件都必须通向可核实的结果。先检查原生默认行为、委托处理器和框架动作，不能仅据元素没有显式事件属性下结论；**禁止交付未绑事件、空函数 `() => {}`、仅打印 `console.log` 或永远停留在 `TODO` 的无动作按钮**；
   - 保存、提交、删除等写操作必须在真实异步请求或持久化返回成功结果后，才允许标记最终成功。乐观界面须区分待确认、已拒绝和结果未知；**严禁在未发起真实请求或忽略失败响应的情况下弹出“保存成功”提示**。若某项功能当前没有后端或数据源支撑，不得渲染假装可用的按钮。
2. **完整覆盖界面五态**：
   - 对涉及数据拉取、筛选或异步提交的流程，必须逐项核对五态，完整实现业务可达的状态及转换，说明不适用项：
     - **加载中（Loading）**：清晰告知正在加载，防止重复误提交或无反馈冻结；
     - **正常态（Ready）**：准确呈现目标数据与主操作；
     - **空态（Empty）**：区分“当前条件无匹配结果”与“业务尚无数据”，提供清空筛选或新建等明确指引；
     - **失败态（Error）**：明确告知失败原因摘要，不伪装成空列表，并尽量保留必要输入/筛选上下文；
     - **恢复态（Recovery）**：提供无需刷新整页的重试或条件重置按钮，并在恢复成功后彻底清除旧错误提示。
3. **内置基础键盘可访问性与合理焦点**：
   - 核心交互优先使用原生 `<button type="submit|button|reset">`、`<a href>` 与显式关联 `<label>` 的表单控件，确保支持自然 `Tab` 导航、`Enter`/`Space` 激活、无键盘陷阱与可见 `:focus-visible` 焦点轮廓；
   - 按紧急程度选用 `role="status"`、`role="alert"` 或等效语义暴露异步加载、保存结果与错误提示，且状态更新不得无故抢占用户正在输入或浏览的焦点。
4. **坚持去装饰化功能文案**：
   - UI 文案只服务于明确任务、字段含义、操作后果、状态变化与错误恢复；
   - 删除堆砌的营销口号、重复性副标题、无意义徽章与“祝贺/极致体验”类废话；不得靠不断追加冗长说明文字去掩盖糟糕的布局或模糊的按钮命名。

5. **区分真实结果与演示数据**。接口未接通时，明确标示样本来源、覆盖分支和缺失能力。请求失败后禁止回填固定排名、库存或交易记录冒充实时结果。演示开关不得悄悄改变正式环境的失败路径。只在任务有对应状态时展示，例如单次保存不需要虚构“空列表”，恢复可以是从错误返回加载再进入正常或空态的动作。
6. **审核意见给出操作和后果**。例如“320 像素下确认键被遮住，键盘无法到达”可以复现。单纯偏好另一种卡片样式应列为建议。检查既有组件、主题和移动端约束，保留必要的单位、费用、风险及撤销条件。

## 原因与典型错误后果

AI 界面生成最常见的质量陷阱是“第一眼好看，上手即崩”：

- 界面摆满“导出 CSV”“保存偏好”“高级筛选”等按钮，点下去却毫无反应，或点击“保存”后用 `setTimeout` 假装成功，刷新页面后数据全部丢失；
- 仅实现数据正常返回时的“理想路径”，一旦接口返回空数组或 `500`，页面要么白屏报错，要么永久卡在骨架屏且没有重试入口；
- 用 `<div onClick>` 冒充按钮并关闭焦点边框，导致键盘与辅助技术用户完全无法操作；同时在表单周围塞满大段空洞的装饰文案，稀释关键错误信息与操作后果提示。

## 正例

用一次只读任务搜索演示五态。调用 `mountSearch` 时传入已校验响应、设置超时并在失败时拒绝的查询函数，返回标题字符串数组。超时是注入函数的调用方契约：组件本身不另设超时，查询永不结算时在途锁会一直占用、界面停在加载态，所以接入方必须保证超时拒绝，不能把无超时的请求直接传进来。组件在原位置重用输入框和状态区，页面卸载时调用返回的清理函数。写入回执与防重另见 `FE-API-002`。

```html
<form id="tasks">
  <label for="term">任务名称</label>
  <input id="term" type="search" />
  <button type="submit" id="submit">查询</button>
  <button type="button" id="reset" hidden>清空筛选</button>
  <button type="button" id="retry" hidden>重试查询</button>
</form>
<p role="status" id="notice"></p>
<ul id="matches"></ul>
```

```js
function mountSearch(search) {
  const form = document.querySelector('#tasks');
  const input = document.querySelector('#term');
  const reset = document.querySelector('#reset');
  const retry = document.querySelector('#retry');
  const notice = document.querySelector('#notice');
  const submit = document.querySelector('#submit');
  const list = document.querySelector('#matches');
  const lifetime = new AbortController();
  const options = { signal: lifetime.signal };
  let generation = 0;
  let active;

  let inFlightQuery = null;
  async function run() {
    const query = input.value.trim();
    // 在途锁（同意图防重）：同一查询在途时重复提交/双击直接忽略，只发一次；
    // 查询词已变化则新意图取代旧请求（abort + 代次守卫），不被锁挡住。
    // 代次守卫只防迟到写回，不防重复发送，故两者都要。
    if (inFlightQuery === query) return;
    inFlightQuery = query;
    submit.setAttribute('aria-busy', 'true');
    const mine = ++generation;
    active?.abort();
    active = new AbortController();
    if (reset === document.activeElement || retry === document.activeElement) input.focus();
    retry.hidden = true;
    list.replaceChildren();
    notice.textContent = '正在查询…';
    try {
      const titles = await search(query, active.signal);
      if (mine !== generation) return;
      for (const title of titles) {
        const item = document.createElement('li');
        item.textContent = title;
        list.append(item);
      }
      reset.hidden = !query;
      notice.textContent = titles.length
        ? `找到 ${titles.length} 项`
        : query
          ? '没有匹配的任务'
          : '暂无任务';
    } catch {
      if (mine !== generation) return;
      // 可恢复的查询失败用 role="status" 礼貌播报并保留重试入口；
      // 阻断性失败（如提交被拒且无恢复路径）才用 role="alert"，按紧急程度区分
      notice.textContent = '查询失败，已保留输入，请重试';
      retry.hidden = false;
      reset.hidden = !query; // 失败态保留清空筛选的恢复路径，不藏 reset
    } finally {
      if (mine === generation) {
        inFlightQuery = null;
        submit.removeAttribute('aria-busy');
      }
    }
  }

  form.addEventListener(
    'submit',
    (event) => {
      event.preventDefault();
      void run();
    },
    options
  );
  retry.addEventListener('click', () => void run(), options);
  reset.addEventListener(
    'click',
    () => {
      input.value = '';
      void run();
    },
    options
  );
  void run();
  return () => {
    generation++;
    active?.abort();
    lifetime.abort();
  };
}
```

检查时让早期请求忽略取消并迟到，再制造一次失败。按键重试后应回到可继续输入的位置，加载完成时若已主动移焦则不再抢回。演示注入的查询只能证明视图行为。真实数据契约另验。

## 反例

```html
<!-- 违规 1：堆砌无信息量的装饰性口号；违规 2：用 div 代替按钮且不可键盘聚焦 -->
<section class="hero-card">
  <span class="badge">AI 智能赋能 · 极速丝滑工作台</span>
  <p>在这里开启前所未有的高效协作之旅，轻松掌控每一份灵感与数据！</p>

  <!-- 违规 3：虚假保存，未发起任何请求且忽略失败直接提示成功 -->
  <div class="fake-btn" onclick="alert('保存成功！')">保存更改</div>

  <!-- 违规 4：无动作死按钮，点击毫无实际业务行为 -->
  <button onclick="console.log('TODO: export')">导出报表</button>
</section>
```

上述反例充斥装饰性宣传废话，缺少加载态、空态、错误态与重试恢复机制，用不可键盘访问的 `<div>` 伪造“保存成功”，并留下了仅打印日志的死按钮。

## 例外与不适用条件

- 纯静态信息展示页面（不涉及异步请求、筛选或表单提交）不强制构造无实际意义的加载态、空态与重试按钮，但仍须遵守语义化 HTML、键盘可用性与文案克制要求。
- 若需求方明确要求先输出不可交互的低保真静态布局草图，必须在交付说明及界面显著位置声明“静态草图，尚未接入真实交互与持久化”，且不得把静态草图作为已完成功能交付。

## 检查方式与覆盖边界

- **浏览器与人工分工**。`tests/e2e/handbook-examples.spec.ts` 直接执行查询正例，模拟迟到、拒绝与恢复。其他操作仍需审核：交互是否真的走得通、保存结果是否忠于真实异步状态、五态是否齐全及文案是否克制，无法由单条静态语法检查器判定。静态切片只查死按钮一小块：应用源码中 JSX 事件处理函数为空、或只打 `console`，由选择器拦截，测试块关闭这两个选择器，正反例夹具在 `fixtures/lint/`；五态、假保存、文案仍靠浏览器走查与评审。
- 建议结合真实浏览器手工走查与 Playwright E2E 断言（覆盖正常流、空结果、失败注入、点击/键盘恢复与保存结果验证）共同验收。
