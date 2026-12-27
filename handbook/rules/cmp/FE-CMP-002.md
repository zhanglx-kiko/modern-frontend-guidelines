---
id: FE-CMP-002
titleZh: 保持组件单一职责与单向数据流契约，优先复用既有基础组件
titleEn: Keep components focused with unidirectional data flow contracts and reuse existing base components
summaryEn: Design components around a single clear responsibility with explicit unidirectional input/output contracts, never mutate parent-owned props in place, and reuse existing base UI components before introducing parallel wrappers.
level: 推荐
chapter: '06'
domain: CMP
status: active
introducedIn: '0.1.0'
scope:
  hosts:
    - browser
    - universal
  phases:
    - authoring
    - ssr
    - client-runtime
    - test
  languages:
    - typescript
    - javascript
    - html
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 展示型基础组件与业务容器组件分层设计
    - 组件 Props/事件契约定义、基础组件库复用与 AI 协作新增页面模块
sources:
  - key: vue-props-guide
    basis: Vue 的 prop 绑定单向下传，但子组件技术上可以改写共享引用的嵌套属性。官方建议通常通过事件通知父级处理。
    boundary: 限制跨组件的隐式修改是这里的工程约定，不能假定框架自动冻结嵌套对象。
  - key: react-controlled-state
    basis: React props 为只读输入，变更经回调交回所有者，受控组件以单一事实源为准。
    boundary: React 专属契约，跨框架统一口径为凌霄版工程约定。
  - key: angular-input-model
    basis: Angular input() 为只读输入，model() 为显式双向绑定协议，变更经隐式 change 事件回传。
    boundary: Angular 专属契约，跨框架统一口径为凌霄版工程约定。
  - key: svelte-bindable-contract
    basis: Svelte props 默认单向，$bindable() 显式开放双向绑定，未声明的 prop 不得被子级改写。
    boundary: Svelte 专属契约，跨框架统一口径为凌霄版工程约定。
  - key: lx-engineering-policy
    basis: '凌霄版将“展示与业务解耦、单向输入输出契约、新增功能前优先检索复用仓库既有基础组件”制定为跨框架【推荐】级组件工程实践，同时防止人工与 AI 协作时产生大量平行重复封装。'
    boundary: '本条为【推荐】级架构设计指导，不教条强制“所有组件必须拆成容器/展示两个文件”，应按复杂度与复用半径适度分层。'
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: '组件职责粒度是否合理、输入输出契约是否清晰以及是否重复造轮子无法通过静态工具通用判定，须通过架构设计与代码评审结合仓库现有组件盘点把关（Vue 单文件组件中直接修改 props 的静态拦截见专项条款 FE-VUE-001）。'
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 核查组件是否存在直接修改父级传入 props 或原地修改父级对象嵌套字段（如 props.filter.level = ...）的行为
    - 核查新增展示组件是否将远程请求、路由跳转或全局存储读写耦合进底层 UI 原语，导致组件无法独立测试与复用
    - 核查新增按钮、输入框、筛选条、空态卡片或弹窗前，是否已检索仓库既有基础组件并优先复用，避免平行封装相似组件
    - 核查组件对外接口（props/inputs 与 events/callbacks）是否精简明确、语义单一，避免透传含糊的万能 config 对象
exceptions:
  allowed: true
  summary: '允许按框架官方受控协议使用双向绑定语法糖；既有基础组件确因无障碍、安全或交互差异无法满足需求时，允许经说明后新建专用组件。'
  conditions:
    - '使用框架官方受控双向绑定原语（如 Vue defineModel() / v-model、Angular model() signal、Svelte $bindable()）时，其底层仍维持父子显式变更同步协议，不违反单向所有权原则，但不得绕过协议原地篡改父级嵌套对象'
    - '一次性极简页面视图逻辑简单且无复用需求时，不必机械拆分为多个仅含数行的“容器组件 + 展示组件”壳文件'
    - '既有基础组件缺失所需无障碍语义或定制交互能力且强行加分支会破坏原组件清晰度时，允许新建专用组件并在评审中说明未复用原因'
  approvalAndVerification: '新增公共组件或拒绝复用既有基础组件时，须在 PR 描述中说明差异边界，并补充契约单测或交互测试确认无隐式反向数据修改。'
relatedRules:
  - FE-CMP-001
  - FE-ARCH-001
  - FE-AGT-002
  - FE-CMP-004
  - FE-TS-002
  - FE-REACT-005
  - FE-VUE-001
  - FE-A11Y-001
keywords:
  zh:
    - 单一职责
    - 单向数据流
    - 组件契约
    - 公共组件API
    - 禁止修改props
    - 组件复用
    - 避免平行封装
  en:
    - single responsibility
    - unidirectional data flow
    - component contract
    - immutable props
    - component reuse
    - avoid parallel wrappers
---

## 正文规定

1. **保持组件单一职责与清晰分层**：
   - 将**可复用展示/基础交互组件**（聚焦视觉结构、键盘无障碍与受控事件输出）与**业务容器/编排层**（负责数据请求、状态机协调、路由与权限判断）合理分离；
   - 单个组件不应同时承担网络请求、复杂数据格式化、多路表单校验、全局状态写回与多区块 DOM 拼装，当组件职责膨胀时按独立业务单元或纯辅助函数拆分。
2. **坚持单向数据流输入输出契约**：
   - 数据自上而下通过只读输入（`props` / `input()` / 构造参数）传入，变更意图自下而上通过语义化回调或显式事件（`onFilterChange`、`emit('select', id)`）交回状态所有者处理；
   - **禁止子组件直接修改父级传入的输入值或原地篡改其嵌套对象/数组字段**，确保状态变更路径唯一且可追踪。
   - **IME 组字口径（与 `FE-REACT-005`、`FE-VUE-001` 一致）**：父级不得逐键变换输入（如 trim/大写）再回写，变换放到失焦或提交时；确需外部同步时，组件跟踪组字状态，组字期间不回写输入框，组字结束后再同步最新外部值。
3. **优先复用既有基础组件，避免平行封装**：
   - 在编写新页面、表单或弹层前（尤其是 AI 协同编码时，联动 `FE-AGT-002`），应先检索当前仓库已有的基础 UI 组件与设计系统原语并优先复用；
   - 不应在未核对现有组件的前提下复制一份仅改了类名或颜色的平行封装（如并存 `SearchInput`、`NewSearchInput`、`CustomSearchBox`）；确需新建时在评审中说明差异（本条为推荐级，复用是默认取向而非硬禁）。
4. **设计公共 API 时先写两个调用点**。明确输入默认值、何时触发事件、载荷是否为快照、外部更新是否回发事件、禁用时哪些动作停止。互斥模式用带判别字段的输入类型表达，不靠多个相互矛盾的开关。

**用一个真实任务决定复用范围。** 接到“给详情页加删除确认”时，先找列表页已有弹窗，核对标题关联、危险动作、等待中防重、失败保留和关闭还焦。只差按钮文字时传入文案。需要不同权限或批量部分成功时，把业务分支放在调用方。

## 原因与典型错误后果

- **隐式反向修改破坏可预测性**：子组件直接执行 `props.filters.keyword = ''` 会绕过父级状态机、校验逻辑与日志钩子，导致相邻兄弟组件或派生计算出现偶发不同步，排障时根本找不到是谁改了数据；
- **巨石组件难以测试与演进**：把 `fetch`、防抖、错误重试、权限判断和 500 行模板全部揉进一个组件后，单元测试被迫构造整套网络与全局环境，微小 UI 调整也可能牵动核心业务回归；
- **平行封装分裂体验与无障碍基线**：不同页面各自手写一套按钮、弹窗或搜索栏，不仅成倍增加样式与维护体积，更会让已修复好的焦点管理、键盘支持与 `320px` 重排在新建平行组件中全部退化。

## 正例

```ts
export interface FilterBarInput {
  readonly query: string;
  readonly activeLevel: 'ALL' | '强制' | '推荐' | '参考';
  readonly disabled?: boolean;
}

export interface FilterBarEvents {
  readonly onQueryChange: (nextQuery: string) => void;
  readonly onLevelChange: (nextLevel: FilterBarInput['activeLevel']) => void;
  readonly onReset: () => void;
}

// 合规：基础展示组件只接收只读输入并派发清晰语义回调，不直接发请求、不原地修改入参。
// 调用方须提供 levelGroup 容器与带 data-level 的按钮；角色与键盘模型由本组件补齐，
// 不能只写 aria-checked 就指望标记自己成立。
export function bindFilterBarView(
  elements: {
    readonly input: HTMLInputElement;
    readonly resetButton: HTMLButtonElement;
    readonly levelGroup: HTMLElement;
    readonly levelButtons: readonly HTMLButtonElement[];
  },
  initialInput: FilterBarInput,
  events: FilterBarEvents
): { readonly update: (nextInput: FilterBarInput) => void; readonly dispose: () => void } {
  const controller = new AbortController();
  const { signal } = controller;
  let latest = initialInput;
  let composing = false;

  const syncInput = (): void => {
    // 组字期间不回写：父级逐键变换（trim/大写）或外部值变化都会打断 IME 并造成光标跳动，
    // 变换放到失焦/提交时；组字结束后由 compositionend 用最新外部值同步一次
    if (!composing && elements.input.value !== latest.query) {
      elements.input.value = latest.query;
    }
  };

  const applyView = (input: FilterBarInput): void => {
    latest = input;
    syncInput();
    elements.input.disabled = Boolean(input.disabled);
    elements.resetButton.disabled = Boolean(input.disabled);

    for (const btn of elements.levelButtons) {
      const checked = btn.dataset.level === input.activeLevel;
      btn.setAttribute('aria-checked', String(checked));
      // roving tabindex：组内只有一个 Tab 停靠点，方向键在组内移动
      btn.tabIndex = checked ? 0 : -1;
      btn.disabled = Boolean(input.disabled);
    }
  };

  // 互斥单选组用 radio 语义，不用 aria-pressed 的 toggle 语义
  elements.levelGroup.setAttribute('role', 'radiogroup');
  for (const btn of elements.levelButtons) btn.setAttribute('role', 'radio');

  elements.input.addEventListener(
    'compositionstart',
    () => {
      composing = true;
    },
    { signal }
  );
  elements.input.addEventListener(
    'compositionend',
    () => {
      composing = false;
      syncInput();
    },
    { signal }
  );
  elements.input.addEventListener(
    'input',
    () => {
      events.onQueryChange(elements.input.value);
    },
    { signal }
  );
  elements.resetButton.addEventListener(
    'click',
    () => {
      events.onReset();
    },
    { signal }
  );

  const VALID_LEVELS: ReadonlySet<string> = new Set(['ALL', '强制', '推荐', '参考']);
  const isValidLevel = (value: string | undefined): value is FilterBarInput['activeLevel'] =>
    value !== undefined && VALID_LEVELS.has(value);

  const selectButton = (btn: HTMLButtonElement): void => {
    if (btn.disabled) return;
    const nextLevel = btn.dataset.level;
    if (isValidLevel(nextLevel)) events.onLevelChange(nextLevel);
  };
  for (const btn of elements.levelButtons) {
    btn.addEventListener('click', () => selectButton(btn), { signal });
  }

  // radio 键盘模型：方向键移动并选中，Home/End 跳首尾；跳过禁用项
  elements.levelGroup.addEventListener(
    'keydown',
    (event) => {
      const enabled = elements.levelButtons.filter((btn) => !btn.disabled);
      const current = enabled.indexOf(document.activeElement as HTMLButtonElement);
      if (current < 0 || enabled.length === 0) return;
      let next: number;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown')
        next = (current + 1) % enabled.length;
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp')
        next = (current - 1 + enabled.length) % enabled.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = enabled.length - 1;
      else return;
      event.preventDefault();
      enabled[next].focus();
      selectButton(enabled[next]);
    },
    { signal }
  );

  applyView(initialInput);
  return { update: applyView, dispose: () => controller.abort() };
}
```

## 反例

```ts
export interface MutableFilterState {
  query: string;
  activeLevel: string;
  results: unknown[];
}

// 违规一：基础筛选控件原地篡改父级传入的可变状态对象，破坏单向数据流
// 违规二：在展示控件内直接耦合网络请求，导致组件无法复用且难以隔离测试
export function mountCoupledFilterBarBad(
  inputEl: HTMLInputElement,
  parentState: MutableFilterState
): void {
  inputEl.addEventListener('input', () => {
    parentState.query = inputEl.value;
    void fetch(`/api/rules?q=${encodeURIComponent(parentState.query)}`)
      .then((res) => res.json())
      .then((data) => {
        parentState.results = data as unknown[];
      });
  });
}
```

## 例外与不适用条件

- 在 Vue（`defineModel()` / `v-model`）、Angular（`model()`）或 Svelte（`$bindable()`）中使用框架官方受控双向绑定语法时，变更事件与状态所有权仍受框架显式协议约束，可按框架规范正常采用；但仍不得绕过协议直接原地修改父级对象深层字段。
- 页面级简单视图若并无跨页复用需求、代码简短清晰，无需为了形式上的分层把 40 行代码强行拆成多层透明转发组件。
- 若现有基础组件确有架构缺陷、无障碍缺口或完全不同的交互契约，可经评审后新建独立组件并记录替代/迁移计划。

## 检查方式与覆盖边界

并排运行旧入口和新入口。取消应各自还焦，拒绝后保留当前对象并允许恢复。如果为了复用必须向通用组件传入路由、权限表和接口地址，优先提取较小的交互部件。

- **仅人工评审（`manual-only`）**：组件职责边界、数据流清晰度以及是否与既有基础组件构成平行重复封装属于设计层评审议题，跨框架层面须通过人工代码评审把关（Vue 单文件组件中直接改写 `props` 的静态拦截规则见第 08 章专项条款 `FE-VUE-001`）。
- **评审重点**：核查新增组件目录前是否盘点过既有组件库、输入对象是否标注 `readonly` 防止原地修改，以及展示组件能否在不启动后端服务的前提下通过纯入参/事件回调完成验证。
