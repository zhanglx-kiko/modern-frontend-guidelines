---
id: FE-AGT-003
titleZh: AI 生成前端界面必须补全真实交互、完整五态、键盘可用性与去装饰化文案
titleEn: AI-generated UI must deliver real interactions, all five UI states, keyboard accessibility, and functional copy
summaryEn: 'Require AI-generated frontend interfaces to wire genuine event handlers and state transitions, implement loading/normal/empty/error/recovery states, ensure keyboard accessibility and focus continuity, strip decorative filler copy, and forbid dead buttons or fake saves.'
level: 强制
chapter: '19'
domain: AGT
status: active
introducedIn: '0.1.0'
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
    boundary: 'WCAG 2.2 界定核心无障碍标准要求；针对 AI 生成界面的完整五态闭环、禁止无动作死按钮与虚假保存、以及去装饰化功能文案规范属于凌霄版自主工程强制条款。'
  - key: w3c-aria-apg-button
    basis: 'W3C WAI-ARIA APG Button 模式明确按钮需支持 Enter 与 Space 键盘激活，并在上下文变化或动态控件移除后合理归置焦点，避免焦点跌落至页面空白处。'
    boundary: 'APG 是官方交互模式参考指南而非规范标准本身，聚焦按钮按键与焦点管理，不涵盖业务状态机五态建模与文案精简准则。'
  - key: lx-engineering-policy
    basis: '凌霄版 AI 界面交付质量红线：要求 AI 输出的界面全部控件真实可用、数据视图覆盖加载/正常/空态/失败/恢复五态、基础键盘可访问且文案克制直指任务，杜绝空壳交互与虚假保存。'
    boundary: '本条适用于可交付生产或功能验收的交互界面；经用户明确要求仅输出不可交互的低保真视觉草图时，必须显式标注为静态原型且不得冒充完整功能。'
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: '按钮是否接入真实逻辑而非空回调、保存反馈是否基于真实异步结果、五态覆盖是否完整以及文案是否去装饰化，无法通过静态语法检查器判定，需通过代码评审结合真实浏览器交互走查与 E2E 断言逐项验证。'
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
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

AI Coding Agent 生成、补全或改版前端用户界面时，必须交付**真实可运行、状态闭环、键盘可达且文案克制**的完整实现：

1. **禁止无动作按钮与虚假保存**：
   - 界面上呈现的每一个按钮、表单提交、筛选器、重置与关闭控件都必须绑定真实的事件处理与状态更新逻辑；**禁止交付未绑事件、空函数 `() => {}`、仅打印 `console.log` 或永远停留在 `TODO` 的无动作按钮**；
   - 保存、提交、删除等写操作必须在真实异步请求或持久化返回成功结果后，才允许更新数据并反馈成功状态；**严禁在未发起真实请求或忽略失败响应的情况下弹出“保存成功”提示**。若某项功能当前没有后端或数据源支撑，不得渲染假装可用的按钮。
2. **完整覆盖界面五态**：
   - 所有涉及数据拉取、筛选或异步提交的界面模块，必须完整建模并渲染五种状态：
     - **加载中（Loading）**：清晰告知正在加载，防止重复误提交或无反馈冻结；
     - **正常态（Ready）**：准确呈现目标数据与主操作；
     - **空态（Empty）**：区分“当前条件无匹配结果”与“业务尚无数据”，提供清空筛选或新建等明确指引；
     - **失败态（Error）**：明确告知失败原因摘要，不伪装成空列表，并尽可能保留必要输入/筛选上下文；
     - **恢复态（Recovery）**：提供无需刷新整页的重试或条件重置按钮，并在恢复成功后彻底清除旧错误提示。
3. **内置基础键盘可访问性与合理焦点**：
   - 核心交互优先使用原生 `<button type="submit|button|reset">`、`<a href>` 与显式关联 `<label>` 的表单控件，确保支持自然 `Tab` 导航、`Enter`/`Space` 激活、无键盘陷阱与可见 `:focus-visible` 焦点轮廓；
   - 通过 `role="status"` 或 `role="alert"` 暴露异步加载、保存结果与错误提示，且状态更新不得无故抢占用户正在输入或浏览的焦点。
4. **坚持去装饰化功能文案**：
   - UI 文案只服务于明确任务、字段含义、操作后果、状态变化与错误恢复；
   - 删除堆砌的营销口号、重复性副标题、无意义徽章与“祝贺/极致体验”类废话；不得靠不断追加冗长说明文字去掩盖糟糕的布局或模糊的按钮命名。

## 原因与典型错误后果

AI 界面生成最常见的质量陷阱是“第一眼好看，上手即崩”：

- 界面摆满“导出 CSV”“保存偏好”“高级筛选”等按钮，点下去却毫无反应，或点击“保存”后用 `setTimeout` 假装成功，刷新页面后数据全部丢失；
- 仅实现数据正常返回时的“理想路径”，一旦接口返回空数组或 `500`，页面要么白屏报错，要么永久卡在骨架屏且没有重试入口；
- 用 `<div onClick>` 冒充按钮并关闭焦点边框，导致键盘与辅助技术用户完全无法操作；同时在表单周围塞满大段空洞的装饰文案，稀释关键错误信息与操作后果提示。

## 正例

```ts
type ViewState =
  | { kind: 'loading' }
  | { kind: 'empty'; query: string }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; items: readonly { id: string; title: string }[] };

interface SaveFeedback {
  readonly phase: 'idle' | 'saving' | 'saved' | 'failed';
  readonly message: string;
}

// 正例：真实五态建模 + 原生按钮语义 + 真实异步保存闭环 + 去装饰化文案
export function renderTaskPanel(
  root: HTMLElement,
  state: ViewState,
  feedback: SaveFeedback,
  actions: {
    onRetryLoad: () => Promise<void>;
    onResetFilter: () => void;
    onSaveDraft: (title: string) => Promise<void>;
    onUnexpectedError: (error: unknown, context: string) => void;
  }
): void {
  root.replaceChildren();

  const statusLive = document.createElement('p');
  statusLive.setAttribute('role', feedback.phase === 'failed' ? 'alert' : 'status');
  statusLive.textContent = feedback.message;
  root.append(statusLive);

  if (state.kind === 'loading') {
    const p = document.createElement('p');
    p.textContent = '正在加载任务列表…';
    root.append(p);
    return;
  }

  if (state.kind === 'error') {
    const err = document.createElement('p');
    err.setAttribute('role', 'alert');
    err.textContent = `加载失败：${state.message}`;
    const retryBtn = document.createElement('button');
    retryBtn.type = 'button';
    retryBtn.textContent = '重试加载';
    retryBtn.addEventListener('click', () => {
      actions.onRetryLoad().catch((error: unknown) => {
        actions.onUnexpectedError(error, 'retry-load');
      });
    });
    root.append(err, retryBtn);
    return;
  }

  if (state.kind === 'empty') {
    const empty = document.createElement('p');
    empty.textContent = `未找到包含“${state.query}”的任务。`;
    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.textContent = '清空筛选';
    resetBtn.addEventListener('click', () => actions.onResetFilter());
    root.append(empty, resetBtn);
    return;
  }

  const form = document.createElement('form');
  const label = document.createElement('label');
  label.htmlFor = 'task-title-input';
  label.textContent = '任务名称';
  const input = document.createElement('input');
  input.id = 'task-title-input';
  input.required = true;
  const saveBtn = document.createElement('button');
  saveBtn.type = 'submit';
  saveBtn.disabled = feedback.phase === 'saving';
  saveBtn.textContent = feedback.phase === 'saving' ? '保存中…' : '保存任务';

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const title = input.value.trim();
    if (!title) return;
    actions.onSaveDraft(title).catch((error: unknown) => {
      actions.onUnexpectedError(error, 'save-draft');
    });
  });

  form.append(label, input, saveBtn);
  root.append(form);
}
```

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

- **仅人工审核（`manual-only`）**：交互是否真实闭环、保存结果是否忠于真实异步状态、五态是否齐全及文案是否克制，无法由单条静态语法检查器判定。
- 建议结合真实浏览器手工走查与 Playwright E2E 断言（覆盖正常流、空结果、失败注入、点击/键盘恢复与保存结果验证）共同验收。
