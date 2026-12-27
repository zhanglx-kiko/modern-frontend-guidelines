<!-- AUTO-GENERATED FILE: 由 scripts/generate.mjs 从 handbook/ 唯一事实源确定性生成，请勿直接手工修改。 -->

# 06-07 组件数据流与 React 专项

> 本切片由《现代前端开发手册（凌霄版）v1.0.0》唯一事实源自动生成，可完全离线使用。本文件共收录 **13** 条正式规则。返回索引请见 [SKILL.md](../SKILL.md) 或速查表 [11-gate-dictionary.md](11-gate-dictionary.md)。

| 规则 ID | 等级 | 章节 | 标题 | 检查与覆盖 |
| :--- | :--- | :--- | :--- | :--- |
| `FE-CMP-001` | 【强制】 | 06 | 坚持单一权威状态源，可计算数据必须实时派生而非维护冗余副本 | 人工评审 |
| `FE-CMP-002` | 【推荐】 | 06 | 保持组件单一职责与单向数据流契约，优先复用既有基础组件 | 人工评审 |
| `FE-CMP-003` | 【强制】 | 06 | 让列表状态跟随业务对象，拒绝按行号提交 | 静态检查 + 人工评审（eslint-plugin-vue `vue/require-v-for-key`） |
| `FE-CMP-004` | 【推荐】 | 06 | 区分受控值、初始值和带版本的编辑草稿 | 人工评审 |
| `FE-CMP-005` | 【推荐】 | 06 | 缓存键覆盖结果依赖，写入后按影响范围刷新 | 人工评审 |
| `FE-CMP-006` | 【推荐】 | 06 | 乐观更新要能撤回自己的改动，保留未知结果 | 人工评审 |
| `FE-CMP-007` | 【推荐】 | 06 | 乐观更新失败时把回滚和冲突摆到用户面前抉择，不悄悄改回去 | 人工评审 |
| `FE-REACT-001` | 【强制】 | 07 | 保持 React 组件与自定义 Hook 渲染纯度 | 浏览器测试 + 人工评审 |
| `FE-REACT-002` | 【强制】 | 07 | 遵守 React Hooks 调用位置规则并准确区分 React 19 use() 例外 | 静态检查 + 浏览器测试 + 人工评审（eslint-plugin-react-hooks `react-hooks/rules-of-hooks`） |
| `FE-REACT-003` | 【推荐】 | 07 | 仅在同步外部系统时使用 useEffect 并声明完整依赖与清理函数 | 静态检查 + 浏览器测试 + 人工评审（eslint-plugin-react-hooks `react-hooks/exhaustive-deps`） |
| `FE-REACT-004` | 【强制】 | 07 | 用组件类型和同级 key 界定 React 草稿的寿命 | 人工评审 |
| `FE-REACT-005` | 【强制】 | 07 | React 受控输入同步回写，耗时结果单独更新 | 人工评审 |
| `FE-REACT-006` | 【参考】 | 07 | 为慢组件使用 memo 前核对重新渲染的原因 | 人工评审 |

## 第 06 章 组件设计、状态管理与数据流

<a id="fe-cmp-001"></a>

### FE-CMP-001【强制】坚持单一权威状态源，可计算数据必须实时派生而非维护冗余副本

- **English**: Maintain a single source of truth by deriving computable data instead of storing redundant state copies
- **Summary**: Store only minimal canonical state as the single source of truth and derive filtered lists, counts, selections, and validation flags reactively on demand across frameworks rather than syncing duplicate state copies.
- **适用作用域**：宿主：browser / universal；阶段：authoring / ssr / client-runtime / test；语言：typescript / javascript；场景：列表筛选、排序、统计计数与当前选中项关联状态；表单校验状态、购物车汇总金额与跨组件共享状态设计
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-REACT-003`、`FE-VUE-001`、`FE-ANG-001`、`FE-SVELTE-001`、`FE-CMP-003`、`FE-CMP-004`、`FE-CMP-005`

#### 正文规定

1. **坚持单一权威状态源（Single Source of Truth）**：组件或状态模块只应存储**最小化、彼此正交的规范源状态**（例如原始列表 `items`、检索词 `query`、筛选等级 `level`、当前选中标识 `selectedId`）。
2. **凡可由现有状态或外部输入计算得到的数据，必须在读取时派生、不维护冗余副本状态**（Vue/Angular `computed` 为惰性求值，读取时才重算，不要理解成立即重算）：
   - 筛选后的列表（`filteredItems`）、命中条数（`matchedCount`）、汇总金额（`totalPrice`）、是否全选（`isAllSelected`）、表单是否可提交（`canSubmit`）以及由 `selectedId` 对应的当前条目对象（`selectedItem`），均必须由源状态派生；
   - **禁止**把同一业务对象同时存放在列表数组与 `selectedItem` 两个独立可变状态中，也**禁止**利用 `useEffect`、`watch`、`effect()` 或 `$effect` 监听源状态变化后再手动 `setState` 同步一份派生副本。
3. **跨框架统一映射落地**：
   - **React 19**：在组件渲染体中直接计算（仅在实测存在高计算开销时以 `useMemo` 纯记忆化），对应专项条款见 `FE-REACT-003`；
   - **Vue 3.5+**：使用纯净无副作用的 `computed()`，对应专项条款见 `FE-VUE-001`；
   - **Angular 22**：使用惰性记忆化的 `computed()` Signal，对应专项条款见 `FE-ANG-001`；
   - **Svelte 5**：使用纯声明式 `$derived` / `$derived.by`，对应专项条款见 `FE-SVELTE-001`；`$derived` 可被临时覆写的写法不属于本条推荐路径，覆写即重新引入副本同步问题；
   - **原生 TypeScript / 通用 Store**：通过纯选择器函数（selector）按需从权威状态快照派生视图模型。

**先确认派生所需的数据是否齐全。** 本地拥有全部订单时可由筛选结果求条数。服务端只返回当前页时，`rows.length` 只能表示本页条数。查询总数、权限判定和结算价等要保留权威结果及其适用条件，不能从局部数据猜测。

#### 原因与典型错误后果

一旦在多处保存同一份业务事实的副本，系统就必须在每一条更新路径（新增、删除、批量刷新、过滤、排序、清空、错误恢复）手工保持副本同步。随着功能迭代，必然出现遗漏路径并引发难以复现的缺陷：

- **状态漂移（State Drift）**：后端刷新了 `rules` 列表更新了某条规则的标题或约束等级，但 `selectedRule` 存的是旧对象副本，导致左侧列表显示新标题、右侧详情仍展示旧内容；
- **多余渲染与时序闪烁**：用副作用钩子把 `query` 同步到 `filteredRules` 状态，会先以旧的 `filteredRules` 渲染一帧（产生错误空态或闪烁），再触发第二次渲染才显示新结果；
- **状态同步死循环**：两个彼此互为副本的状态在副作用里互相写回，极易触发无限重渲染或竞态覆盖。

#### 正例

```ts
export interface RuleSummary {
  readonly id: string;
  readonly title: string;
  readonly level: '强制' | '推荐' | '参考';
}

// 权威源状态仅保存最小正交集合：规则全量、检索词、等级筛选、当前选中 ID
export interface ExplorerCanonicalState {
  readonly rules: readonly RuleSummary[];
  readonly query: string;
  readonly levelFilter: 'ALL' | '强制' | '推荐' | '参考';
  readonly selectedRuleId: string | null;
}

export interface ExplorerDerivedView {
  readonly filteredRules: readonly RuleSummary[];
  readonly totalCount: number;
  readonly matchedCount: number;
  readonly selectedRule: RuleSummary | null;
}

// 纯函数实时派生（在 React 渲染体、Vue/Angular computed、Svelte $derived 中同样适用）
export function deriveExplorerView(state: ExplorerCanonicalState): ExplorerDerivedView {
  const normalizedQuery = state.query.trim().toLowerCase();

  const filteredRules = state.rules.filter((rule) => {
    const levelMatched = state.levelFilter === 'ALL' || rule.level === state.levelFilter;
    if (!levelMatched) {
      return false;
    }
    if (normalizedQuery === '') {
      return true;
    }
    return (
      rule.id.toLowerCase().includes(normalizedQuery) ||
      rule.title.toLowerCase().includes(normalizedQuery)
    );
  });

  // 选中详情从全量 rules 派生：被筛选掉后详情仍保留，是否保留由产品定义；
  // 若产品要求筛掉即清空本页目标，按 FE-CMP-003 的口径在筛选变化时清 selectedRuleId
  const selectedRule =
    state.selectedRuleId === null
      ? null
      : (state.rules.find((rule) => rule.id === state.selectedRuleId) ?? null);

  return {
    filteredRules,
    totalCount: state.rules.length,
    matchedCount: filteredRules.length,
    selectedRule
  };
}
```

#### 反例

```ts
// 违规：把可计算的 filteredRules、matchedCount 与整对象 selectedRule 存成并行可变副本
export class RedundantExplorerStore {
  rules: RuleSummary[] = [];
  query = '';
  filteredRules: RuleSummary[] = [];
  matchedCount = 0;
  selectedRule: RuleSummary | null = null;

  setRules(nextRules: RuleSummary[]): void {
    this.rules = nextRules;
    // 缺陷一：更新源数据时漏同步 filteredRules、matchedCount 与 selectedRule，立即产生状态漂移
  }

  selectRule(rule: RuleSummary): void {
    // 缺陷二：缓存整对象副本，后续源列表刷新标题或状态后 selectedRule 仍停留在旧快照
    this.selectedRule = { ...rule };
  }

  setQuery(nextQuery: string): void {
    this.query = nextQuery;
    this.filteredRules = this.rules.filter((item) => item.title.includes(nextQuery));
    // 缺陷三：忘记同步 matchedCount，界面计数与列表条数不一致
  }
}
```

#### 例外与检查边界

- **表单本地编辑草稿**：用户正在编辑尚未提交的表单时，父级传入的初始数据（如 `initialDraft`）代表“编辑起点”而非实时镜像；此时维护本地可编辑副本并在保存时回写权威源属于合理设计，但须以明确命名（`initial*` / `default*`）和受控重置机制界定边界。
- **高开销纯派生缓存**：若经性能剖析确认某派生计算（如对数万行数据建倒排索引）确实造成交互掉帧，应优先使用框架官方记忆化派生原语（`computed`、`$derived`、`useMemo`），而不是将派生结果降级为靠副作用手动同步的可变副本状态。

把全量 56 项换成服务器返回的末页 6 项。页面应区分本页 6 项与总计 56 项。如果协议没有返回总数，则显示已知范围或下一页状态。

- **仅人工评审（`manual-only`）**：通用静态检查器无法跨框架自动判定某字段究竟是业务独立草稿还是可派生的冗余状态，因此本条在跨框架层标为 `manual-only`（各框架的具体反模式检查如 Vue `vue/no-side-effects-in-computed-properties` 见第 07–10 章专项规则）。
- **验证建议**：在状态模块单元测试中显式验证“源列表刷新后筛选视图、统计数与选中项详情始终保持一致”，无需手工调用额外的同步方法。

#### 依据与边界

- FRAMEWORK · React Official Docs — Choosing the State Structure（2026-12-27）。React 官方文档 Choosing the State Structure 明确指出应避免冗余状态（Avoid redundant state）与重复对象副本（Avoid duplication in state）：凡是可由 props 或既有 state 直接计算得出的值应于渲染阶段派生，选中项应存 ID 而非整对象副本。 属于 React 框架官方文档佐证（FRAMEWORK），具体到渲染期直接计算或 useMemo 缓存语法仅适用于 React；跨框架统一抽象归属凌霄版 LX 工程原则。
- FRAMEWORK · Vue.js Official Guide — Computed Properties（2026-12-27）。Vue.js 官方文档 Computed Properties 规定依赖响应式源状态的数据应通过无副作用的 computed getter 派生，避免手动维护另一份 ref 并用侦听器同步拷贝。 属于 Vue 3.5+ 框架官方文档佐证（FRAMEWORK），用于说明 Vue 体系下的标准派生原语。
- FRAMEWORK · Angular Official Docs — Signals Overview（2026-12-27）。Angular 官方文档 Signals Overview 说明应以最小可写 signal 作为源状态，通过惰性且带记忆化的 computed() signal 派生只读计算状态，而非在 effect() 中写回副本 signal。 属于 Angular 22.x 框架官方文档佐证（FRAMEWORK），用于说明 Signals 体系下的标准派生原语。
- FRAMEWORK · Svelte 5 Official Docs — $derived & Runes（2026-12-27）。Svelte 5 官方文档 $derived & Runes 说明应使用无副作用的 $derived / $derived.by 声明式派生值，而非用 $effect 手动把变更同步进冗余 $state。 属于 Svelte 5 Runes 官方文档佐证（FRAMEWORK），不适用于 Svelte 4 旧版 $: 反应式语句的混用场景。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-18）。凌霄版将 React、Vue、Angular、Svelte 及原生状态机共同遵循的“最小规范状态 + 实时纯派生”提炼为第 06 章跨框架强制条款，从架构源头消除多份状态不同步导致的数据漂移与幽灵渲染。 允许在实测性能瓶颈处使用各框架纯记忆化派生原语，也允许表单草稿按明确编辑生命周期初始化本地副本，禁止以副作用监听偷偷同步可计算副本。

#### 人工评审要点

- 核查状态结构中是否同时存储了源集合与可计算副本（如同时存 items 与 filteredItems、filteredCount、selectedItem 整对象副本）
- 核查选中项是否仅保存唯一标识（selectedId）并在读取时从源集合实时查出，避免源列表刷新后详情展示过期副本
- 核查是否存在用 useEffect / watch / effect / $effect 监听某状态变更并立刻 setState 写入派生值的反模式
- 核查派生计算函数是否保持纯净无副作用，避免在 getter 或派生计算中修改源状态或发起请求

---

<a id="fe-cmp-002"></a>

### FE-CMP-002【推荐】保持组件单一职责与单向数据流契约，优先复用既有基础组件

- **English**: Keep components focused with unidirectional data flow contracts and reuse existing base components
- **Summary**: Design components around a single clear responsibility with explicit unidirectional input/output contracts, never mutate parent-owned props in place, and reuse existing base UI components before introducing parallel wrappers.
- **适用作用域**：宿主：browser / universal；阶段：authoring / ssr / client-runtime / test；语言：typescript / javascript / html；场景：展示型基础组件与业务容器组件分层设计；组件 Props/事件契约定义、基础组件库复用与 AI 协作新增页面模块
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-CMP-001`、`FE-ARCH-001`、`FE-AGT-002`、`FE-CMP-004`、`FE-TS-002`

#### 正文规定

1. **保持组件单一职责与清晰分层**：
   - 将**可复用展示/基础交互组件**（聚焦视觉结构、键盘无障碍与受控事件输出）与**业务容器/编排层**（负责数据请求、状态机协调、路由与权限判断）合理分离；
   - 单个组件不应同时承担网络请求、复杂数据格式化、多路表单校验、全局状态写回与多区块 DOM 拼装，当组件职责膨胀时按独立业务单元或纯辅助函数拆分。
2. **坚持单向数据流输入输出契约**：
   - 数据自上而下通过只读输入（`props` / `input()` / 构造参数）传入，变更意图自下而上通过语义化回调或显式事件（`onFilterChange`、`emit('select', id)`）交回状态所有者处理；
   - **禁止子组件直接修改父级传入的输入值或原地篡改其嵌套对象/数组字段**，确保状态变更路径唯一且可追踪。
3. **优先复用既有基础组件，避免平行封装**：
   - 在编写新页面、表单或弹层前（尤其是 AI 协同编码时，联动 `FE-AGT-002`），必须先检索当前仓库已有的基础 UI 组件与设计系统原语并优先复用；
   - 严禁在未核对现有组件的前提下复制一份仅改了类名或颜色的平行封装（如并存 `SearchInput`、`NewSearchInput`、`CustomSearchBox`）。
4. **设计公共 API 时先写两个调用点**。明确输入默认值、何时触发事件、载荷是否为快照、外部更新是否回发事件、禁用时哪些动作停止。互斥模式用带判别字段的输入类型表达，不靠多个相互矛盾的开关。

**用一个真实任务决定复用范围。** 接到“给详情页加删除确认”时，先找列表页已有弹窗，核对标题关联、危险动作、等待中防重、失败保留和关闭还焦。只差按钮文字时传入文案。需要不同权限或批量部分成功时，把业务分支放在调用方。

#### 原因与典型错误后果

- **隐式反向修改破坏可预测性**：子组件直接执行 `props.filters.keyword = ''` 会绕过父级状态机、校验逻辑与日志钩子，导致相邻兄弟组件或派生计算出现偶发不同步，排障时根本找不到是谁改了数据；
- **巨石组件难以测试与演进**：把 `fetch`、防抖、错误重试、权限判断和 500 行模板全部揉进一个组件后，单元测试被迫构造整套网络与全局环境，微小 UI 调整也可能牵动核心业务回归；
- **平行封装分裂体验与无障碍基线**：不同页面各自手写一套按钮、弹窗或搜索栏，不仅成倍增加样式与维护体积，更会让已修复好的焦点管理、键盘支持与 `320px` 重排在新建平行组件中全部退化。

#### 正例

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

// 合规：基础展示组件只接收只读输入并派发清晰语义回调，不直接发请求、不原地修改入参
export function bindFilterBarView(
  elements: {
    readonly input: HTMLInputElement;
    readonly resetButton: HTMLButtonElement;
    readonly levelButtons: readonly HTMLButtonElement[];
  },
  initialInput: FilterBarInput,
  events: FilterBarEvents
): { readonly update: (nextInput: FilterBarInput) => void; readonly dispose: () => void } {
  const controller = new AbortController();

  const applyView = (input: FilterBarInput): void => {
    // 父级不得逐键变换输入（如 trim/大写）再回写：组字期回写会打断 IME 并造成光标跳动，
    // 变换放到失焦/提交时；此处仅在外部值真正变化且不在组字时同步
    if (elements.input.value !== input.query) {
      elements.input.value = input.query;
    }
    elements.input.disabled = Boolean(input.disabled);
    elements.resetButton.disabled = Boolean(input.disabled);

    for (const btn of elements.levelButtons) {
      const level = btn.dataset.level;
      // 互斥单选组用 radio 语义（容器 role="radiogroup"、按钮 role="radio"），不用 aria-pressed 的 toggle 语义
      btn.setAttribute('aria-checked', String(level === input.activeLevel));
      btn.disabled = Boolean(input.disabled);
    }
  };

  elements.input.addEventListener(
    'input',
    () => {
      events.onQueryChange(elements.input.value);
    },
    { signal: controller.signal }
  );

  elements.resetButton.addEventListener(
    'click',
    () => {
      events.onReset();
    },
    { signal: controller.signal }
  );

  const VALID_LEVELS: ReadonlySet<string> = new Set(['ALL', '强制', '推荐', '参考']);
  const isValidLevel = (value: string | undefined): value is FilterBarInput['activeLevel'] =>
    value !== undefined && VALID_LEVELS.has(value);

  for (const btn of elements.levelButtons) {
    btn.addEventListener(
      'click',
      () => {
        const nextLevel = btn.dataset.level;
        if (isValidLevel(nextLevel)) {
          events.onLevelChange(nextLevel);
        }
      },
      { signal: controller.signal }
    );
  }

  applyView(initialInput);

  return {
    update: applyView,
    dispose: () => controller.abort()
  };
}
```

#### 反例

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

#### 例外与检查边界

- 在 Vue（`defineModel()` / `v-model`）、Angular（`model()`）或 Svelte（`$bindable()`）中使用框架官方受控双向绑定语法时，变更事件与状态所有权仍受框架显式协议约束，可按框架规范正常采用；但仍不得绕过协议直接原地修改父级对象深层字段。
- 页面级简单视图若并无跨页复用需求、代码简短清晰，无需为了形式上的分层把 40 行代码强行拆成多层透明转发组件。
- 若现有基础组件确有架构缺陷、无障碍缺口或完全不同的交互契约，可经评审后新建独立组件并记录替代/迁移计划。

并排运行旧入口和新入口。取消应各自还焦，拒绝后保留当前对象并允许恢复。如果为了复用必须向通用组件传入路由、权限表和接口地址，优先提取较小的交互部件。

- **仅人工评审（`manual-only`）**：组件职责边界、数据流清晰度以及是否与既有基础组件构成平行重复封装属于设计层评审议题，跨框架层面须通过人工代码评审把关（Vue 单文件组件中直接改写 `props` 的静态拦截规则见第 08 章专项条款 `FE-VUE-001`）。
- **评审重点**：核查新增组件目录前是否盘点过既有组件库、输入对象是否标注 `readonly` 防止原地修改，以及展示组件能否在不启动后端服务的前提下通过纯入参/事件回调完成验证。

#### 依据与边界

- FRAMEWORK · Vue.js Official Style Guide（2026-12-27）。Vue 风格指南将建议区分为不同优先级。 风格分类不能直接决定本手册的规则等级，输入行为另查 Vue Props 指南。
- FRAMEWORK · Vue — Props（2026-12-27）。Vue 的 prop 绑定单向下传，但子组件技术上可以改写共享引用的嵌套属性。官方建议通常通过事件通知父级处理。 限制跨组件的隐式修改是这里的工程约定，不能假定框架自动冻结嵌套对象。
- FRAMEWORK · React — Sharing State Between Components（2026-12-27）。React props 为只读输入，变更经回调交回所有者，受控组件以单一事实源为准。 React 专属契约，跨框架统一口径为凌霄版工程约定。
- FRAMEWORK · Angular — Accepting data with input properties（2026-12-27）。Angular input() 为只读输入，model() 为显式双向绑定协议，变更经隐式 change 事件回传。 Angular 专属契约，跨框架统一口径为凌霄版工程约定。
- FRAMEWORK · Svelte — $bindable（2026-12-27）。Svelte props 默认单向，$bindable() 显式开放双向绑定，未声明的 prop 不得被子级改写。 Svelte 专属契约，跨框架统一口径为凌霄版工程约定。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-18）。凌霄版将“展示与业务解耦、单向输入输出契约、新增功能前优先检索复用仓库既有基础组件”制定为跨框架【推荐】级组件工程实践，同时防止人工与 AI 协作时产生大量平行重复封装。 本条为【推荐】级架构设计指导，不教条强制“所有组件必须拆成容器/展示两个文件”，应按复杂度与复用半径适度分层。

#### 人工评审要点

- 核查组件是否存在直接修改父级传入 props 或原地修改父级对象嵌套字段（如 props.filter.level = ...）的行为
- 核查新增展示组件是否将远程请求、路由跳转或全局存储读写耦合进底层 UI 原语，导致组件无法独立测试与复用
- 核查新增按钮、输入框、筛选条、空态卡片或弹窗前，是否已检索仓库既有基础组件并优先复用，避免平行封装相似组件
- 核查组件对外接口（props/inputs 与 events/callbacks）是否精简明确、语义单一，避免透传含糊的万能 config 对象

---

<a id="fe-cmp-003"></a>

### FE-CMP-003【强制】让列表状态跟随业务对象，拒绝按行号提交

- **English**: Bind row state and actions to a stable identity
- **Summary**: Use stable keys and selected IDs. After reordering or filtering, derive the visible selection and verify the action target independently of its position.
- **适用作用域**：宿主：browser / universal；阶段：authoring / ssr / client-runtime / test；语言：javascript / typescript（ES2022+ / TypeScript 6.0）；场景：排序、筛选、虚拟列表和批量勾选操作
- **验证与门禁**：静态检查 + 人工评审（eslint-plugin-vue `vue/require-v-for-key`）（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-REACT-004`、`FE-CMP-001`、`FE-HTML-002`、`FE-API-002`

#### 正文规定

能插入、重排或复用的行，必须用稳定且在对应集合内唯一的身份关联组件状态、草稿与操作对象。不得用当前下标、可变名称或每次渲染新生成的随机数承担这一职责。编号只在租户内唯一时，还要隔离租户。

区分三种标识。渲染键用于匹配实例，业务标识用于读写，DOM 标识用于标签和说明关联。新增未保存行可在创建时分配本地键，收到服务器编号后明确如何保留编辑状态。

#### 原因与典型错误后果

先选第二行，再按名称倒序。若只存下标，勾选可能跳到另一条记录。即使渲染键正确，按下标构造批量请求仍会处理错误对象。

#### 正例

```js
// 选中集合用带租户作用域的复合键，跨租户同号不会串；此操作明确只处理可见选中行
export function scopedKey(tenantId, id) {
  return `${tenantId}:${id}`;
}
export function selectedVisibleIds(tenantId, rows, selectedKeys) {
  return rows.filter((row) => selectedKeys.has(scopedKey(tenantId, row.id))).map((row) => row.id);
}
const selected = new Set([scopedKey('t1', 'B')]);
selectedVisibleIds('t1', [{ id: 'B' }, { id: 'A' }], selected); // ['B']
```

渲染键与业务标识同源（框架写法见 `FE-REACT-004`）：

```tsx
// 合规：key 用稳定业务标识，不用下标；行内草稿状态随业务对象走
rows.map((row) => <RowEditor key={row.id} row={row} />);
```

#### 反例

```js
const checkedIndexes = new Set([1]); // 初始顺序 A、B
const sorted = [{ id: 'B' }, { id: 'A' }];
const targets = sorted.filter((_, i) => checkedIndexes.has(i)); // 误指向 A
```

#### 例外与检查边界

完全固定的无状态展示项可以按位置渲染。一旦允许插入、重排、编辑或选择，重新评估键的稳定性和业务标识。

在 A、B 中选 B 并填写草稿，倒序后检查草稿和选中仍属于 B。筛掉 B 后本页目标为空，恢复筛选后按约定处理原选择。

本例只演示可见选中项的计算与渲染键取法，不能据此推断框架实例、跨页选择和后端授权均已验证。静态切片只覆盖 Vue：`vue/require-v-for-key` 查模板 `v-for` 缺 `key`，正反例夹具在 `fixtures/lint/`，覆盖标 `partial`。React 的 `key`（没装 react 插件，选择器分不清 Fragment）、`key` 用得对不对（`key={index}` 照样过）查不到，仍靠评审与测试。

#### 依据与边界

- FRAMEWORK · React — Rendering Lists（2026-12-27）。React 用稳定的兄弟节点 key 匹配重排前后的条目。 组件 key 不会自动成为提交参数或 DOM id。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-18）。可移动行的选中、草稿和提交对象均以稳定身份关联。 选择仅限本页还是跨页保留由产品定义。

#### 人工评审要点

- 在 A、B 中选 B 并填写草稿，倒序后检查草稿和选中仍属于 B。筛掉 B 后本页目标为空，恢复筛选后按约定处理原选择。

---

<a id="fe-cmp-004"></a>

### FE-CMP-004【推荐】区分受控值、初始值和带版本的编辑草稿

- **English**: Separate controlled values from versioned drafts
- **Summary**: Choose an owner for each field. Initialize a draft once per editing session and reconcile background changes without overwriting dirty input.
- **适用作用域**：宿主：browser / universal；阶段：authoring / ssr / client-runtime / test；语言：javascript / typescript（ES2022+ / TypeScript 6.0）；场景：新增编辑共用表单、后台刷新和切换记录
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-CMP-001`、`FE-CMP-002`、`FE-UX-002`、`FE-API-002`

#### 正文规定

同一个字段只选一个当前值所有者。受控模式读取上游 `value` 并报告变更意图。非受控模式只在初始化或明确重置时采用 `defaultValue`，不要每次收到新属性都重置用户输入。不同字段可采用不同模式。

进入编辑时记下对象和基准版本，新增时单独建立空草稿。后台刷新可以更新未改动的表单。已修改时保留草稿并提示冲突，不得偷偷把基准版本替换为新版本。切换记录前决定保存、暂存还是放弃。

#### 原因与典型错误后果

用户编辑甲的地址时，后台收到新版甲。直接覆盖会丢字。只更新版本却保留旧草稿，提交时又会绕过原本可发现冲突的版本检查。

#### 正例

```ts
type Entry = { id: string; version: number; name: string };
type Draft = Entry & { dirty: boolean };

export type RefreshOutcome =
  | { readonly kind: 'switch-required'; readonly draft: Draft; readonly next: Entry }
  | { readonly kind: 'stale'; readonly draft: Draft }
  | { readonly kind: 'conflict'; readonly draft: Draft; readonly next: Entry }
  | { readonly kind: 'adopted'; readonly draft: Draft };

export function onRefresh(draft: Draft, next: Entry): RefreshOutcome {
  // 切换到另一条记录：返回显式信号，调用方必须先决定保存/暂存/放弃，
  // 禁止静默返回旧草稿让界面继续显示上一条记录
  if (draft.id !== next.id) return { kind: 'switch-required', draft, next };
  if (next.version <= draft.version) return { kind: 'stale', draft };
  // 后台新版内容与草稿相同则不报冲突；dirty 是保守标记（改回原值仍为真），以内容比较兜底
  if (draft.dirty && draft.name !== next.name) return { kind: 'conflict', draft, next };
  return { kind: 'adopted', draft: { ...next, dirty: false } };
}

// 冲突解决动作示例：保留草稿内容、把基准推进到新版，提交时仍带新版 version 做乐观锁校验
export function keepDraftOnConflict(draft: Draft, next: Entry): Draft {
  return { ...draft, version: next.version, dirty: draft.name !== next.name };
}
```

#### 反例

```ts
function overwriteDraft(draft: { name: string; dirty: boolean }, refreshedName: string) {
  draft.name = refreshedName;
  draft.dirty = false;
}
```

#### 例外与检查边界

只读详情可始终跟随权威数据。示例假定同一对象版本单调递增，若服务只返回不透明标签，应按协议比较并单独防护读取乱序。

编辑甲的版本 3 并输入新名称，再推送版本 4。检查名称和基准版本 3 都保留，同时提示冲突。未修改的对照组应显示版本 4。

本例只处理一条刷新通知：冲突状态包含在返回类型中（kind 为 conflict 并携带新版），调用方保存该结果直至用户明确选择保留草稿或采用新版；dirty 为保守标记，是否报冲突以内容比较为准。版本冲突机制为凌霄版工程约定，React 来源只支撑受控/非受控区分。本仓未自动验证业务表单生命周期。

#### 依据与边界

- FRAMEWORK · React — Sharing State Between Components（2026-12-27）。React 文档按某一信息由父级输入还是内部状态驱动来讨论受控与非受控。 具体表单控件的受控协议以所用框架为准。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-18）。以编辑会话区分初始快照与未保存修改。 版本冲突检测依赖服务端提供并核验版本。

#### 人工评审要点

- 编辑甲的版本 3 并输入新名称，再推送版本 4。检查名称和基准版本 3 都保留，同时提示冲突。未修改的对照组应显示版本 4。

---

<a id="fe-cmp-005"></a>

### FE-CMP-005【推荐】缓存键覆盖结果依赖，写入后按影响范围刷新

- **English**: Key cached results by scope and invalidate affected views
- **Summary**: Include identity, filters, sorting and pagination in cache identity. Invalidate affected lists and summaries after writes and guard in-flight refreshes.
- **适用作用域**：宿主：browser / universal；阶段：authoring / ssr / client-runtime / test；语言：javascript / typescript（ES2022+ / TypeScript 6.0）；场景：按租户或用户缓存分页列表、详情与聚合计数
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-CMP-006`、`FE-CMP-001`、`FE-ASYNC-001`、`FE-SSR-001`

#### 正文规定

请求层管理服务器数据快照。输入焦点、展开项、未提交的筛选草稿留在页面。只有真正影响响应的已提交参数才进入查询键，包括查看者范围、排序、页大小与游标；筛选字段须逐项入键，漏掉任一筛选字段都会让不同查询共享结果。使用非敏感作用域标识，避免把凭据写进缓存键；搜索文本原文入键可能含敏感内容，键会进入日志与持久化缓存时须评估脱敏或只存摘要。

写入确认后列出受影响的详情、列表、筛选分组与总数；乐观写入（`FE-CMP-006`）的失效时机须约定：确认后失效是默认，乐观时先失效会让待确认状态被重取结果覆盖。明确哪些立即更新、哪些标为陈旧并在再次可见时重取。退出账号时隔离或清除旧缓存，阻止迟到的旧请求重新填充。

#### 原因与典型错误后果

只更新当前行看似正确，移到“已归档”后，“待处理”总数和其他页仍显示旧记录。只按页码缓存，则切换组织后可能瞬间展示上个组织的数据。

#### 正例

```ts
type Query = { text: string; sort: string; size: number; cursor: string | null };

export function pageKey(viewerScope: string, q: Query) {
  return ['reports', viewerScope, q.text, q.sort, q.size, q.cursor] as const;
}
// 对按数组前缀失效的缓存，写入后可匹配此查看范围的全部列表。
export const listsToRefresh = (viewerScope: string) => ['reports', viewerScope] as const;
```

#### 反例

```ts
export function pageKey(page: number) {
  return ['reports', page]; // 不同用户、查询和排序共享同一结果
}
```

#### 例外与检查边界

无需共享的短生命周期数据可以不缓存。完全公开且与身份无关的字典可共享，仍应约定刷新和版本策略。

相同筛选切换账号，两次响应逆序完成，旧数据不得出现。归档一项后检查原列表、目标列表和计数，再返回未激活的旧分页。

本仓未安装示例所述查询库，键和前缀为设计示例，匹配和重取行为需对照实际实现。

#### 依据与边界

- FRAMEWORK · TanStack Query — Query Keys（2026-12-27）。TanStack Query v5 建议把查询函数依赖且影响结果的变量纳入键。 各缓存实现对对象、数组和散列的处理不同。
- FRAMEWORK · TanStack Query — Query Invalidation（2026-12-27）。失效可标记陈旧并触发特定活动查询重取。 不代表所有条目立即获得最新结果。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-18）。把查看者范围和写入影响显式纳入缓存设计。 不要求安装本条引用的框架。

#### 人工评审要点

- 相同筛选切换账号，两次响应逆序完成，旧数据不得出现。归档一项后检查原列表、目标列表和计数，再返回未激活的旧分页。

---

<a id="fe-cmp-006"></a>

### FE-CMP-006【推荐】乐观更新要能撤回自己的改动，保留未知结果

- **English**: Reconcile optimistic changes by operation
- **Summary**: Keep confirmed data separate from pending intent. Revert only the rejected operation and reconcile unknown outcomes before retrying.
- **适用作用域**：宿主：browser / universal；阶段：authoring / ssr / client-runtime / test；语言：javascript / typescript（ES2022+ / TypeScript 6.0）；场景：可逆的收藏、重命名和列表局部状态变更
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-CMP-005`、`FE-API-002`、`FE-ASYNC-001`、`FE-UX-001`

#### 正文规定

需要即时反馈且错误可恢复时，可以将待确认意图叠加到权威快照上。明确显示等待状态。确认时采用服务端回执，明确拒绝时只撤回对应操作。缺少决定性结果时标记待核对，查证前不要自行宣告失败或重复写入。

同一对象的操作可串行处理。确需并发时，要约定顺序和冲突处理，基于新的确认快照重新应用仍有效的意图：最小判定规则是——意图的目标字段未被新确认值改动、且意图仍基于当前确认版本时可重应用；目标字段已被他人改动或版本已推进则停下让用户确认，不得自动重放。不能用较早请求的整份列表备份覆盖当前状态。

#### 原因与典型错误后果

甲、乙同时改名，乙先成功，甲随后被拒。恢复旧列表会把乙也改回去。用户再刷新却发现乙已成功，容易重复执行原操作。

#### 正例

```ts
// 同一行只有一个未决操作，调用方已核对行标识。
// confirmedName 固化前提：它始终是服务端已确认值，乐观值只存在于 pending 中
type Row = {
  confirmedName: string;
  pending?: { op: string; name: string; unknown: boolean };
};
type Result = { state: 'confirmed'; name: string } | { state: 'denied' | 'unknown' };

// 乐观显示 = 确认值叠加待确认意图；界面读这个派生值，不直接读 confirmedName
export function displayName(row: Row): string {
  return row.pending ? row.pending.name : row.confirmedName;
}

export function settle(row: Row, op: string, result: Result): Row {
  if (!row.pending || row.pending.op !== op) return row;
  if (result.state === 'confirmed') return { confirmedName: result.name };
  // 明确拒绝只撤回本操作，显示自动回到确认值，不动其他已确认写入
  if (result.state === 'denied') return { confirmedName: row.confirmedName };
  return { ...row, pending: { ...row.pending, unknown: true } };
}
```

#### 反例

```ts
function rejectOne<T>(list: { rows: T[] }, beforeAllWrites: T[]) {
  list.rows = beforeAllWrites; // 覆盖另一条已确认的成功写入
}
```

#### 例外与检查边界

不可逆动作可以只显示处理中。支付、发布等高后果场景优先等待明确回执，避免用乐观界面暗示业务完成。

让乙先成功、甲后拒绝，乙的新名称必须保留。将甲改为超时，应显示待核对且保留操作标识，查证确认后再消除标记。

示例只裁决单行回执，未执行查证请求。本仓未自动验证业务回滚与跨对象并发。

#### 依据与边界

- FRAMEWORK · React — useOptimistic（2026-12-27）。React useOptimistic 支持在 Action 期间从基础状态叠加临时更新派生乐观视图，Action 结束后自动回退，仅作概念参照。 本条正例是自维护的 settle 状态机（待确认意图可跨 Action 保留并标记待核对），不是 useOptimistic 的实现；客户端状态变化不能证明服务端写入或回滚。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-18）。使用操作标识分离拒绝、确认和未知结果，按对象恢复。 服务端版本与幂等协议须由具体项目提供。

#### 人工评审要点

- 让乙先成功、甲后拒绝，乙的新名称必须保留。将甲改为超时，应显示待核对且保留操作标识，查证确认后再消除标记。

---

<a id="fe-cmp-007"></a>

### FE-CMP-007【推荐】乐观更新失败时把回滚和冲突摆到用户面前抉择，不悄悄改回去

- **English**: Surface optimistic rollback and conflicts for the user to resolve instead of silently reverting
- **Summary**: Mark optimistic values as pending, roll back only your own fields while preserving user input, and present version conflicts as an explicit choice.
- **适用作用域**：宿主：browser / universal；阶段：authoring / ssr / client-runtime / test；语言：javascript / typescript（ES2022+ / TypeScript 6.0）；场景：两人同时改同一条记录，一方保存时发现版本已被对方推进；列表里改名、改状态先上屏，服务端拒绝后界面要退回且不能吞掉用户新输入
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-CMP-004`、`FE-CMP-005`、`FE-CMP-006`、`FE-UX-001`

#### 正文规定

FE-CMP-006 讲的是状态机：确认值与待确认意图分开、拒绝只撤自己的操作、结果未知先核对。本条接着讲用户看得见的那一半——回滚和冲突发生时，界面怎么交代。最伤人的不是保存失败，而是界面悄悄把值改回去，用户还以为自己改成功了，过两天才发现数据是旧的。

1. **乐观值要看得出是「还没确认」。** 待确认的值在界面上应有可感知的标记，比如行尾的「同步中」小字、轻微的视觉区分；不能只靠颜色深浅，读屏用户也要能听到状态。标记不是装饰：它是在提前告诉用户「这个值还可能退回去」，真退回时才不算被偷袭。确认成功后标记消失，不要长期挂着。
2. **回滚只退自己那份，别连坐。** 服务端明确拒绝时，只把本次操作改的字段退回确认值；等待期间用户在别的字段、甚至同一输入框里新敲的内容是草稿，不属于本次操作，不能跟着一起消失（草稿归属见 FE-CMP-004）。回滚后给一句明确提示，说明哪项没保存成功、为什么；提示用 `aria-live` 播报，但不要抢焦点——用户可能正在下一行打字。焦点原本在被回滚的控件上时，把焦点留在原地并让用户能直接改完重提。
3. **冲突不是失败，是要用户拍板。** 收到 409/412 或等效的版本冲突响应时，说明别人先改了同一份数据。这时不能自动重试覆盖（那是把对方的修改无声抹掉），也不能直接把用户的值丢掉。界面应把三样东西摆出来：你改成的值、服务端现在的值、（有条件时）你动手之前的原值，并给出明确选项——保留我的（以服务端新版本为基线重新提交）、用对方的（放弃我的修改）、逐字段挑（多字段时）。用户选之前，他的修改以草稿形式保留，关掉弹窗不等于放弃。冲突响应最好带服务端当前值与新版本号，省得前端再查一次；契约没带时，前端重新拉取后再呈现，拉取期间保留用户草稿。
4. **同一对象上的乐观操作要排队或串行。** 用户连改两次同一字段，前一次还没确认，后一次的基线版本就已经不可靠。简单做法是同一对象同时只允许一个待确认操作，后续修改先攒成草稿；确需并发时，每次提交带基线版本，冲突按第 3 条呈现。临时 ID 的新建条目被确认后换成正式 ID，排队中引用临时 ID 的后续操作要跟着改指向，不能发到一个不存在的 ID 上。
5. **结果未知不许伪装成回滚。** 超时、断网这类没拿到结论的情况，按 FE-CMP-006 标记待核对，界面文案是「结果确认中」，不是「保存失败已退回」。先把值退回去再查证出其实已保存，用户会再改一遍，冲突就是这么人为制造出来的。

#### 原因与典型错误后果

整表快照回滚是最常见的事故：甲改名被拒，界面恢复到操作前的整份列表，乙刚保存成功的新名字也跟着变回旧的，乙刷新后发现又好了，两个人开始怀疑系统。冲突自动后写覆盖更安静也更危险：甲乙同改标题，甲的提交晚到一秒，乙的修改无声消失，事后谁都说不清。还有一种是回滚时把输入框清空——用户改了一长段说明，保存被拒，界面退回旧值且草稿没了，他只能凭记忆重打。

#### 正例

单字段的冲突裁决（确认值、待确认意图、冲突三态分开；抉择是纯函数，界面只负责呈现）：

```ts
type FieldState =
  | { kind: 'confirmed'; value: string; version: number }
  | { kind: 'pending'; confirmed: string; version: number; mine: string }
  | {
      kind: 'conflict';
      base: string; // 我动手之前的值
      mine: string; // 我想改成的值，抉择前一直保留
      theirs: string; // 服务端当前值
      serverVersion: number;
    };

// 收到 409/412：不覆盖、不丢弃，转成冲突态等用户抉择
export function onConflict(
  state: Extract<FieldState, { kind: 'pending' }>,
  server: { value: string; version: number }
): FieldState {
  return {
    kind: 'conflict',
    base: state.confirmed,
    mine: state.mine,
    theirs: server.value,
    serverVersion: server.version
  };
}

export function resolveConflict(
  state: Extract<FieldState, { kind: 'conflict' }>,
  choice: 'keep-mine' | 'take-theirs'
): FieldState {
  if (choice === 'take-theirs') {
    return { kind: 'confirmed', value: state.theirs, version: state.serverVersion };
  }
  // 保留我的：以服务端新版本为基线重新进入待确认，提交时带 serverVersion，
  // 若期间又被改动，会再次收到冲突而不是悄悄覆盖
  return {
    kind: 'pending',
    confirmed: state.theirs,
    version: state.serverVersion,
    mine: state.mine
  };
}

// 明确拒绝时的回滚：只退回确认值。用户等待期间新输入的草稿由调用方
// 单独持有（见 FE-CMP-004），不在这里被清掉。
export function onRejected(state: Extract<FieldState, { kind: 'pending' }>): FieldState {
  return { kind: 'confirmed', value: state.confirmed, version: state.version };
}
```

界面侧：`pending` 时行尾显示「同步中」；`conflict` 时弹出抉择，文案如「标题已被同事改成『新版方案』，你改的是『最终版方案』，保留哪一个？」；回滚时用 `aria-live` 播报「标题未保存成功，已恢复为原值，你输入的内容还在」。

#### 反例

```ts
// 冲突自动重试覆盖：对方的修改被无声抹掉
async function saveWithForce(id: string, title: string) {
  const res = await fetch(`/api/docs/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ title })
  });
  if (res.status === 409) {
    // 拿到最新版本后原样再发一遍，等于宣布「我赢」
    const latest = await (await fetch(`/api/docs/${id}`)).json();
    await fetch(`/api/docs/${id}`, {
      method: 'PUT',
      headers: { 'If-Match': latest.etag },
      body: JSON.stringify({ title })
    });
  }
}
```

```ts
// 整表快照回滚：连带撤销别人已确认的修改，还顺手清掉用户草稿
function onSaveError() {
  rows = snapshotBeforeEdit;
  draftInput.value = '';
  showToast('保存失败');
}
```

#### 例外与检查边界

点赞、收藏、已读标记这类低后果、可逆、单字段开关，自动退回加一句提示就够了，不必弹抉择。字段本身可安全自动合并的（如标签集合的增删、互不重叠的字段各改各的），可按契约自动合并，但合并结果要让用户看得见、查得到。已经用 CRDT 等机制做实时协同收敛的编辑器，不再叠加本条的抉择界面。支付、发布等高后果操作本来就不该乐观上屏，见 FE-CMP-006。

开两个账号改同一条记录：乙先保存，甲再保存应看到冲突抉择，分别选「保留我的」与「用对方的」，最终值与版本号都对得上。乐观保存被拒时，等待期间新输入的内容和焦点都还在。只用键盘和读屏走一遍回滚与冲突提示，确认不看颜色也能明白发生了什么、该选什么。

本仓未自动验证冲突呈现与回滚保留输入，双账号并发与读屏体验须在目标应用实测；冲突响应是否携带当前值与版本号取决于项目契约。

#### 依据与边界

- FRAMEWORK · React — useOptimistic（2026-12-27）。React useOptimistic 支持在 Action 期间从基础状态叠加临时更新派生乐观视图，Action 结束后自动回退，说明乐观值应是叠加在确认值之上的临时层而非改写确认值本身。 useOptimistic 的自动回退不处理版本冲突的呈现与抉择；冲突如何摆给用户、保留哪一版，是本条的工程要求，不是框架行为。
- STANDARD · IETF RFC 9110 — HTTP Semantics（2026-12-27）。409 表示请求与目标资源当前状态冲突，412 表示 If-Match 等前置条件不成立，两者都说明客户端所依据的版本已经过期。 状态码不携带合并策略；冲突响应里是否带服务端当前值与新版本号，由接口契约约定。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-18）。回滚只撤自己改的字段，保留回滚期间用户新输入的草稿与焦点位置；同字段冲突必须让用户在「我的版本 / 对方版本」之间显式抉择，禁止自动后写覆盖；回滚与冲突都要有可感知的提示，不能只靠颜色变化。 低后果、可逆的开关类操作可以简化为自动退回加一句提示；实时协同编辑的自动合并（如 CRDT）不在本条范围。

#### 人工评审要点

- 甲乙同改一字段，乙先保存成功，甲保存收到冲突后能看到自己的值与乙的值，并能分别选择保留哪一版
- 乐观值被拒绝回滚时，用户在等待期间新输入的内容与焦点不丢失
- 仅用键盘与读屏走一遍回滚与冲突提示，确认不靠颜色也能感知发生了什么

---

## 第 07 章 React 专项

<a id="fe-react-001"></a>

### FE-REACT-001【强制】保持 React 组件与自定义 Hook 渲染纯度

- **English**: Keep React components and custom Hooks pure during rendering
- **Summary**: Keep React function components and custom Hooks idempotent and side-effect free during render: never mutate props, state, or external variables in place, and move external side effects to event handlers or Effects.
- **适用作用域**：宿主：browser / node / universal；阶段：authoring / ssr / hydration / client-runtime；语言：typescript / javascript（TypeScript 6.0 / ES2022+）；组件框架：React 19.x；场景：React 函数组件渲染逻辑与派生值计算；自定义 Hook（use\*）参数转换、派生封装与渲染期逻辑
- **验证与门禁**：浏览器测试 + 人工评审（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-CMP-001`、`FE-CSS-006`、`FE-A11Y-006`、`FE-REACT-002`、`FE-REACT-003`、`FE-SSR-002`

#### 正文规定

1. **渲染必须幂等（Idempotent）**：对于相同的 `props`、`state` 与 `context` 输入，React 函数组件与自定义 Hook 每次执行渲染都**必须返回等价的结果**，不得依赖随调用次数飘移的隐藏可变状态。
2. **禁止在渲染期间直接修改既有数据**：
   - 禁止原地修改传入的 `props` 对象或数组（如 `props.items.sort()`、`props.filter.keyword = ''`）；
   - 禁止直接修改当前 `state` 对象或嵌套字段后再传给 `setState`，必须构造新的不可变引用；
   - 禁止在 JSX 元素创建后继续修改其 `props` 对象，也不得修改已传递给自定义 Hook 的外部对象参数。
3. **禁止在渲染期间执行外部副作用**：不得在组件函数体或自定义 Hook 顶层直接发起网络请求、修改真实 DOM、`document.title`、写入 `localStorage`、注册定时器或修改模块级可变变量。用户触发的写入放到事件处理器，持续同步外部系统时使用带适当清理的 Effect。由框架管理的服务端只读加载遵循 `FE-SSR-002`，不要把服务端读取误迁到客户端 Effect。
4. **禁止在渲染期间以 `ref.current` 驱动渲染输出**：`ref` 是脱离 React 渲染数据流的逃生舱，渲染函数体不得读取或改写会影响 JSX 输出的 `ref.current` 值；唯一例外是惰性初始化的判空读（`if (ref.current === null)` 后赋一次昂贵纯对象，且不影响本次渲染输出，见例外）。

#### 原因与典型错误后果

React 19 的并发渲染、Transitions 中断重启、Suspense 挂起恢复、开发态 `<StrictMode>` 双重调用以及 React Compiler 自动记忆化优化，全部建立在“渲染函数是纯函数”这一前提之上。

一旦在渲染期间直接修改外部对象或触发副作用，会引发以下高隐蔽性缺陷：

- **StrictMode 或并发重绘下状态错乱**：渲染函数被执行两次时，原地 `push` 会导致列表项翻倍，模块级计数器自增会导致序号跳变；
- **界面不更新或局部失真**：原地修改 `state` 数组再调用 `setItems(items)`，由于对象引用未变，React 的 `Object.is` 判定会跳过重渲染；
- **SSR 与水合错配**：在渲染体中直接读取可变全局变量或执行副作用，极易造成服务端 HTML 与客户端首屏水合输出不一致，甚至在服务端并发请求间发生状态串扰。

#### 正例

按钮的 `aria-pressed` 和可见的“已选”都取自 `isSelected`。标记只重复状态，向辅助技术隐藏它，按钮名称就不会随选择变化。焦点移开后仍能辨认选中项。

```tsx
import { useState } from 'react';

export interface RuleSummary {
  readonly id: string;
  readonly title: string;
  readonly priority: number;
}

interface RuleListProps {
  readonly items: readonly RuleSummary[];
  readonly activeCategory: string;
}

export function RuleList({ items, activeCategory }: RuleListProps) {
  const [selectedIds, setSelectedIds] = useState<readonly string[]>([]);

  // 合法：基于不可变副本排序，不修改 props.items 原数组
  const sortedItems = [...items].sort((a, b) => a.priority - b.priority);

  // 合法：local mutation 仅修改本次渲染新建的局部 Map
  const badgeById = new Map<string, string>();
  for (const item of sortedItems) {
    badgeById.set(item.id, `${activeCategory}:${item.priority}`);
  }

  // 合法：在事件处理器中以不可变方式更新 state
  function handleToggleSelect(ruleId: string): void {
    setSelectedIds((prev) =>
      prev.includes(ruleId) ? prev.filter((id) => id !== ruleId) : [...prev, ruleId]
    );
  }

  return (
    <ul>
      {sortedItems.map((item) => {
        const isSelected = selectedIds.includes(item.id);
        return (
          <li key={item.id}>
            <button
              type="button"
              aria-pressed={isSelected}
              onClick={() => handleToggleSelect(item.id)}
            >
              {item.title} ({badgeById.get(item.id)})
              {isSelected && <span aria-hidden="true"> 已选</span>}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
```

#### 反例

```tsx
import { useRef, useState } from 'react';

interface MutableRule {
  id: string;
  title: string;
  priority: number;
}

let renderSequence = 0;

export function ImpureRuleList({ items }: { items: MutableRule[] }) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const renderCountRef = useRef(0);

  // 违规一：原地修改 props.items，破坏调用方数据且在并发/StrictMode 下产生不可预期排序
  items.sort((a, b) => a.priority - b.priority);

  // 违规二：在渲染期间修改模块级变量并作为展示输出，破坏渲染幂等性
  renderSequence += 1;

  // 违规三：在渲染期间读写 ref.current 参与界面输出
  renderCountRef.current += 1;

  // 违规四：在渲染期间直接修改外部 DOM 属性（副作用应移入 useEffect）
  document.title = `规则总数：${items.length}`; // SSR 下 document 不存在，会直接抛错，不只是副作用

  function handleSelectBroken(ruleId: string): void {
    // 违规五：原地修改现有 state 数组并传入同一引用，React 会跳过重渲染
    selectedIds.push(ruleId);
    setSelectedIds(selectedIds);
  }

  return (
    <section>
      <p>
        批次 {renderSequence} / 渲染 {renderCountRef.current}
      </p>
      {items.map((item) => (
        <button key={item.id} type="button" onClick={() => handleSelectBroken(item.id)}>
          {item.title}
        </button>
      ))}
    </section>
  );
}
```

#### 例外与检查边界

- **局部对象组装（Local Mutation）合法**：在本次渲染调用内部新创建的数组、对象或 `Map`/`Set`，在尚未传递出去之前对其调用 `.push()`、`.set()` 不会影响任何外部状态，属于完全合规的纯渲染实现。
- **一次性惰性 Ref 初始化**：若某纯工具对象构造开销极高且不能在模块顶层创建，允许在渲染期间执行幂等的 `if (ref.current === null) { ref.current = createInstance(); }`，但不得在渲染期间读取该可变内部状态以改变渲染输出。
- **作用域边界**：本条仅适用于 React 组件与自定义 Hook；非 React 领域算法内部为性能执行的受控局部原地修改不受本条限制。

- `tests/e2e/business-examples.spec.ts` 用 `examples/react-next/` 锁定的 React 执行正例。冻结输入后核对排序，按空格选中、移开焦点、按回车取消，确认名称稳定、按下状态和可见标记同步。这项测试只能发现本例路径上的问题。
- **下游工程补充手段与覆盖边界**：下游 React 19 工程应在开发态启用 `<StrictMode>` 主动暴露双重渲染下的非幂等缺陷，并可按需接入 React Compiler / `eslint-plugin-react-hooks` 的纯度相关规则做静态辅助；但静态分析难以识别跨多层辅助函数间接修改入参或深层对象引用的行为，仍需结合不可变类型约束（`readonly`）、单元测试与人工评审兜底。

#### 依据与边界

- FRAMEWORK · React Official Docs — Components and Hooks must be pure（2026-12-27）。React 19 官方 Rules of React 明确要求组件与自定义 Hook 在渲染期间必须保持幂等与纯净，不可直接修改 props、state、已有外部对象或执行外部副作用。 本条属于 React 渲染模型与并发调度契约，不冒充 ECMAScript 语言标准；仅约束 React 组件与自定义 Hook，不影响普通非 React 业务函数。
- OFFICIAL · W3C WAI-ARIA Authoring Practices Guide (APG) — Button Pattern（2026-12-27）。切换按钮保留稳定的标签，用 aria-pressed 表达按下状态。 可见状态可以用文字或形状表达。本例的文字随同一份 React 状态渲染，样式由项目决定。

#### 人工评审要点

- 核对组件函数体与自定义 Hook 顶层是否对 props、state 数组或对象调用 sort/reverse/splice/push 或直接属性赋值
- 核对渲染期间是否存在网络请求、DOM 读写、document.title 变更、定时器注册或模块级可变变量自增等外部副作用
- 核对渲染期间是否调用 Date.now()/Math.random() 等非确定输入决定输出（幂等要求），此类值应由 props 传入或在事件/Effect 中取得
- 核对是否在渲染期间读取或写入 ref.current 作为界面输出依据，导致并发中断重启或 StrictMode 双重渲染时输出不一致
- 核对开发环境下开启 <StrictMode> 时，同一批输入渲染两次是否得到完全一致的界面输出与状态

---

<a id="fe-react-002"></a>

### FE-REACT-002【强制】遵守 React Hooks 调用位置规则并准确区分 React 19 use() 例外

- **English**: Follow the Rules of Hooks and distinguish the React 19 use() conditional exception
- **Summary**: Call traditional React Hooks only at the top level of React function components or custom Hooks, while accurately distinguishing React 19 use(Promise | Context) which may be called inside conditionals and loops.
- **适用作用域**：宿主：browser / node / universal；阶段：authoring / ssr / hydration / client-runtime；语言：typescript / javascript（TypeScript 6.0 / ES2022+）；组件框架：React 19.x；场景：React 函数组件与自定义 Hook 中的状态、引用与副作用 Hook 编排；React 19 中使用 use(Promise | Context) 进行条件化资源或上下文读取
- **验证与门禁**：静态检查 + 浏览器测试 + 人工评审（eslint-plugin-react-hooks `react-hooks/rules-of-hooks`）（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-REACT-001`、`FE-REACT-003`

#### 正文规定

1. **传统 Hooks 必须仅在顶层无条件调用**：在 React 函数组件或自定义 Hook 中调用 `useState`、`useEffect`、`useMemo`、`useCallback`、`useRef`、`useContext` 及任意自定义 `use*` Hook 时，**必须保证它们位于函数顶层、在所有早退 `return` 之前**，严禁置于 `if` 条件分支、`for`/`while`/`.map()` 循环、`try/catch/finally` 代码块或嵌套回调中。
2. **仅从 React 函数调用 Hooks**：不得在普通 JavaScript 工具函数、类组件方法、事件处理回调或 `useMemo`/`useEffect` 回调体内调用 Hooks。
3. **准确区分 React 19 `use()` API 的条件调用例外**：
   - React 19 提供的 `use(Promise | Context)` 允许在 `if` 条件分支、早退 `return` 之后以及循环内部调用，可用于按需读取 `Context` 或解包来自服务端/缓存层的 `Promise`；
   - `use()` **仍然必须**在 React 函数组件或自定义 Hook 内部调用，不得在事件处理器或普通模块函数中调用；
   - 不得以 `use()` 的条件调用特性为借口，把传统 Hook（例如 `useContext`、`useState` 或内部调用了传统 Hook 的自定义 Hook）放入条件或循环中；
   - 当 `use()` 读取 `Promise` 时，外层必须有 `<Suspense>` 承接挂起；Promise 可能拒绝时还必须有 Error Boundary 承接失败。不得在客户端渲染函数内每次无缓存地重新 `new Promise` / `fetch()` 后直接传给 `use()`。
   - **禁止把 `use()` 包在 `try/catch/finally` 里**：挂起与拒绝靠外层边界处理，预期拒绝应在资源层先转换为可展示的业务结果。
4. **保持规范命名**：自定义 Hook 必须以 `use` 加大写字母命名（如 `useRuleFilter`）；内部不调用任何 Hook 或 `use()` 的纯工具函数不得以 `use` 开头命名。

#### 原因与典型错误后果

React 依靠调用顺序关联各次渲染中的状态。若条件分支跳过或新增一次 `useState`，后续状态可能读错位置，也可能触发 Hook 数量不一致的运行时错误。首次访问正常不能证明切换条件后仍然安全。

React 19 允许在条件与循环中通过 `use()` 读取 Context 或 Promise，但不能把 `use()` 包在 `try/catch` 里。挂起与失败交给外层边界，也可先在资源层将预期拒绝转换为可展示的业务结果。

#### 正例

```tsx
import { createContext, use, useState } from 'react';

interface DensityContextValue {
  readonly compact: boolean;
}

const DensityContext = createContext<DensityContextValue>({ compact: false });

interface RuleDetail {
  readonly id: string;
  readonly summary: string;
  readonly body: string;
}

interface RulePreviewCardProps {
  readonly enabled: boolean;
  readonly detailPromise: Promise<RuleDetail> | null;
}

export function RulePreviewCard({ enabled, detailPromise }: RulePreviewCardProps) {
  // 合法：所有传统 Hook 都在函数顶层、早退 return 之前无条件调用
  const [expanded, setExpanded] = useState(false);

  if (!enabled || detailPromise === null) {
    return null;
  }

  // 合法（React 19 官方例外）：use(Context) 与 use(Promise) 允许在早退条件之后调用
  // 前提：仍在 React 函数组件内部，且 detailPromise 由父级缓存/服务端传入并受 Suspense 保护
  const { compact } = use(DensityContext);
  const detail = use(detailPromise);

  return (
    <article data-compact={compact}>
      <p>{detail.summary}</p>
      <button type="button" aria-expanded={expanded} onClick={() => setExpanded((prev) => !prev)}>
        {expanded ? '收起' : '展开'}
      </button>
      {expanded && <p>{detail.body}</p>}
    </article>
  );
}
```

#### 反例

```tsx
import { createContext, use, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext<'light' | 'dark'>('light');

interface BrokenPanelProps {
  readonly ruleId: string | null;
  readonly tags: readonly string[];
}

export function BrokenRulePanel({ ruleId, tags }: BrokenPanelProps) {
  if (!ruleId) {
    return <p>未选择规则</p>;
  }

  // 违规一：早退 return 之后调用传统 Hook，会在 ruleId 由空变为非空时破坏 Hook 链表顺序
  const [pinned, setPinned] = useState(false);

  // 违规二：误将传统 useContext 当作 React 19 use() 放入条件分支
  const theme = pinned ? useContext(ThemeContext) : 'light';

  // 违规三：在循环中调用传统 Hook，tags 长度变化将导致运行期崩溃
  for (const tag of tags) {
    useEffect(() => {
      console.info(tag);
    }, [tag]);
  }

  function handleInspect(): void {
    // 违规四：在事件处理函数中调用 React 19 use()，use() 同样只允许在组件或自定义 Hook 渲染期调用
    const currentTheme = use(ThemeContext);
    setPinned(currentTheme === 'dark');
  }

  return (
    <button type="button" data-theme={theme} onClick={handleInspect}>
      {ruleId}
    </button>
  );
}
```

#### 例外与检查边界

- **传统 Hooks 无例外**：`useState`、`useEffect`、`useMemo`、`useCallback`、`useRef`、`useContext` 及一切自定义 Hook 不接受任何“条件调用”或“循环调用”豁免；需要按条件启用时，可让顶层 Hook 在内部处理条件，或拆出独立子组件进行条件渲染。
- **React 19 `use()` 仅放宽条件与循环约束**：不放宽“必须在组件/自定义 Hook 内调用”的约束，也不适用于早于 React 19 的版本（React 18 及更早版本不存在 `use()` API）。
- **跨框架不适用**：Vue Composables、Svelte Runes 或 Angular Signals 拥有各自的上下文绑定规则，不得将本条机械套用到非 React 项目。

- **静态检查（`static`）**：本仓 `eslint.config.mjs` 已启用 `eslint-plugin-react-hooks` 7.1.1 的 `react-hooks/rules-of-hooks: 'error'`，并通过 `fixtures/lint/` 正反例 `.tsx` 夹具及 `examples/react-next/src/components/RuleChecklistClient.tsx` 生产路径内存探针验证。
- **真实浏览器样板与人工评审边界（`browser` / `manual`）**：`scripts/verify-examples.mjs` 在真实 Chromium 中验证 React 19 + Next.js 16 样板交互；静态规则依赖组件与 `use*` 命名约定，无法证明传入 `use(promise)` 的 Promise 是否在渲染期被重复创建或外包 `<Suspense>` 与 Error Boundary，这些边界仍须组件/浏览器测试与人工评审核验。

#### 依据与边界

- FRAMEWORK · React Official Docs — Rules of Hooks（2026-12-27）。React 19 官方 Rules of Hooks 规定传统 Hook 只能在 React 函数组件或自定义 Hook 的顶层无条件调用，确保每次渲染的 Hook 调用链顺序稳定一致。 适用于 React 函数组件与以 use 命名的自定义 Hook；不得套用为其他框架组合式函数（如 Vue Composables）的通用语法限制。
- FRAMEWORK · React Official Docs — use API Reference（2026-12-27）。React 19 官方 use API 参考明确说明 use(Promise | Context) 与传统 Hook 不同，允许在 if 条件分支、早退逻辑之后以及循环语句中调用，但仍须位于组件或自定义 Hook 内部。 该条件调用例外仅适用于 React 19 内置 use() API，不放宽 useState、useEffect、useMemo、useRef、useContext 或自定义 Hook 的顶层调用约束。
- TOOL · React Official Docs — eslint-plugin-react-hooks (rules-of-hooks & exhaustive-deps)（2026-12-27）。官方 eslint-plugin-react-hooks 7.x 的 react-hooks/rules-of-hooks 规则可对传统 Hook 调用位置和 React 19 use() 语义提供静态诊断。 静态规则依赖组件与自定义 Hook 的标准命名约定（大驼峰组件名、use 前缀 Hook 名）；命名不规范或动态高阶封装可能导致误报或漏报。

#### 人工评审要点

- 核对所有传统 Hook（useState/useEffect/useMemo/useRef/useContext 及自定义 use* Hook）是否均位于组件或自定义 Hook 顶层，未出现在 if/else、早退 return 之后、循环、try/catch 或事件回调中
- 核对使用 React 19 use(resource) 时，是否仍位于 React 函数组件或自定义 Hook 内部，且未误将传统 Hook 一并放入条件分支
- 核对向 use(promise) 传入的 Promise 是否在渲染外部创建或缓存，外层具备 <Suspense>（Promise 可能拒绝时另有 Error Boundary），且 use() 未被包在 try/catch/finally 中
- 核对不调用任何 Hook 的普通工具函数是否避免了误用 use 前缀命名，以免误导静态检查器与协作者

---

<a id="fe-react-003"></a>

### FE-REACT-003【推荐】仅在同步外部系统时使用 useEffect 并声明完整依赖与清理函数

- **English**: Use useEffect only to synchronize with external systems with exhaustive dependencies and cleanup
- **Summary**: Use effects for external synchronization, derive values during render and submit writes from event handlers. Isolate detail state by record, declare all reactive dependencies and clean up pending work.
- **适用作用域**：宿主：browser / universal；阶段：authoring / client-runtime；语言：typescript / javascript（TypeScript 6.0 / ES2022+）；组件框架：React 19.x；场景：订阅浏览器 DOM 事件、定时器、WebSocket 与第三方非 React 组件实例；根据 Props/State 变化同步拉取外部数据并在卸载或切换时清理
- **验证与门禁**：静态检查 + 浏览器测试 + 人工评审（eslint-plugin-react-hooks `react-hooks/exhaustive-deps`）（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-CMP-005`、`FE-CMP-001`、`FE-ASYNC-001`、`FE-PERF-003`、`FE-REACT-001`、`FE-SSR-001`

#### 正文规定

本条为【推荐】级：其中清理函数与依赖数组完整性是硬性子项（缺失即泄漏/陈旧闭包），Effect 动机限定（只同步外部系统）为建议子项，按场景取舍但须能说明理由。

1. **严格限定 `useEffect` 的使用动机**：仅当组件需要与 React 之外的**外部系统**保持同步时（例如浏览器全局事件、定时器、WebSocket、`IntersectionObserver`、第三方非 React DOM 组件、基于当前展示参数的网络订阅或拉取），才应编写 `useEffect`。
2. **禁止用 `useEffect` 替代纯派生计算或事件响应**：
   - 可由现有 `props` 与 `state` 直接推导的值，应在渲染期间直接计算（开销显著时使用 `useMemo`），不得额外维护一份冗余 `state` 再用 `useEffect` 同步写入；
   - 由用户点击、提交等显式交互引发的动作应写在对应事件处理函数中，不得通过“事件里改一个状态 -> `useEffect` 里监听它去发请求”绕远路；
   - 切换目标实体需要重置子表单状态时，优先通过变更子组件 `key` 重置实例，而非在 `useEffect` 中批量手动重置字段。
3. **声明完整、诚实的依赖数组**：Effect 体内读取的所有响应式值（`props`、`state` 以及组件体内派生的变量和函数）都**必须**如实列入依赖数组。禁止通过 `eslint-disable` 屏蔽 `react-hooks/exhaustive-deps` 来“让它只在挂载时运行一次”；若依赖触发了预期外的重跑，应通过函数式更新 `setState((prev) => ...)`、将常量或纯函数移出组件、或在 Effect 内部声明局部函数等方式重构代码。
4. **始终返回对称清理函数**：凡是注册监听器、定时器、观察者、第三方实例或发起异步请求的 `useEffect`，都必须返回清理函数（`return () => { ... }`）撤销注册或通过 `AbortController` 或等价的过期保护（如局部 `cancelled` 标志）阻断过期响应写回——两者满足其一即可，请求类优先 `AbortController`，不可取消的任务用代次/标志兜底（协同遵守 `FE-ASYNC-001` 与 `FE-PERF-003`）。

#### 原因与典型错误后果

评审时先问触发原因。直接打开详情链接、点击搜索结果或使用浏览器后退，都需要同步当前记录。只有用户确认保存时才需要提交修改。用“进入已编辑状态”触发提交，恢复本地草稿也可能意外发出写请求。

- **冗余状态与双重渲染闪烁**：在 `useEffect` 中把 `props` 同步到 `state`，会导致组件先用旧状态提交一次屏幕绘制，再紧接着触发第二次重渲染，造成肉眼可见的闪屏并放大级联重渲染链；
- **隐藏依赖导致闭包陈旧（Stale Closure）**：为了“避免重跑”而刻意删减依赖并压制 lint 告警，会让回调长期持有过期的 `props`/`state` 快照，在用户切换筛选条件或账号后提交错误数据；
- **缺少清理引发泄漏与竞态**：忘记移除 `window` 监听器、关闭 `setInterval` 或中止旧请求，在路由切换与参数快速变更后会引发内存持续增长，甚至出现旧接口晚到覆盖当前详情页的严重竞态缺陷。

#### 正例

列表和视口监听保留在外层（视口宽度这类外部可变值，官方更推荐 `useSyncExternalStore` 订阅，下例用 Effect 同步是可接受的简化写法；手写 fetch 无缓存去重，共享服务器数据应走查询缓存层，见 `FE-CMP-005`）。把 `key` 放在随记录切换而重置的详情子树上，避免先画出旧记录再等 Effect 清空它。若子树还包含未提交的草稿，应先按业务约定保留或确认舍弃，不能靠换键静默丢弃。

```tsx
import { useEffect, useState } from 'react';

interface RuleDetail {
  readonly id: string;
  readonly title: string;
}

function isRuleDetail(value: unknown, expectedId: string): value is RuleDetail {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    'id' in value &&
    'title' in value &&
    typeof value.id === 'string' &&
    value.id === expectedId &&
    typeof value.title === 'string' &&
    value.title.trim().length > 0
  );
}

interface RuleDetailPanelProps {
  readonly ruleId: string;
  readonly filterKeyword: string;
  readonly items: readonly RuleDetail[];
}

export function RuleDetailPanel({ ruleId, filterKeyword, items }: RuleDetailPanelProps) {
  // SSR 与水合首帧都不输出猜测的宽度，挂载后才测量。
  const [viewportWidth, setViewportWidth] = useState<number>();

  // 合规一：派生列表直接在渲染期计算，不使用多余 useEffect + setState
  const visibleItems = items.filter((item) =>
    item.title.toLowerCase().includes(filterKeyword.trim().toLowerCase())
  );

  // 合规二：同步外部浏览器 resize 事件，依赖诚实且返回对称清理函数
  useEffect(() => {
    function handleResize(): void {
      setViewportWidth(window.innerWidth);
    }
    window.addEventListener('resize', handleResize);
    handleResize();
    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return (
    <section data-viewport={viewportWidth}>
      <p>匹配条目：{visibleItems.length}</p>
      <Detail key={ruleId} ruleId={ruleId} />
    </section>
  );
}

type Result = { status: 'loading' } | { status: 'ready'; detail: RuleDetail } | { status: 'error' };

function Detail({ ruleId }: { ruleId: string }) {
  const [result, setResult] = useState<Result>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  // 合规三：同步外部网络资源，完整声明目标 ruleId 和重试次数 attempt，同时结合 AbortController 与局部 cancelled 标志
  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;
    const timer = setTimeout(() => controller.abort(), 8_000);

    async function loadDetail(): Promise<void> {
      try {
        const response = await fetch(`/api/rules/${encodeURIComponent(ruleId)}`, {
          signal: controller.signal
        });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const payload: unknown = await response.json();
        if (cancelled) return;
        if (!isRuleDetail(payload, ruleId)) {
          throw new Error('规则详情返回结构无效或与目标编号不匹配');
        }
        setResult({ status: 'ready', detail: payload });
      } finally {
        clearTimeout(timer);
      }
    }

    loadDetail().catch(() => {
      if (!cancelled) setResult({ status: 'error' });
    });

    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller.abort();
    };
  }, [ruleId, attempt]);

  function reload(): void {
    if (result.status === 'loading') return;
    setResult({ status: 'loading' });
    setAttempt((n) => n + 1);
  }

  return (
    <>
      <p role="status">
        {result.status === 'loading' && '正在加载详情'}
        {result.status === 'ready' && result.detail.title}
        {result.status === 'error' && '详情加载失败，请重新加载'}
      </p>
      <button type="button" aria-disabled={result.status === 'loading'} onClick={reload}>
        重新加载
      </button>
    </>
  );
}
```

#### 反例

```tsx
import { useEffect, useState } from 'react';

interface RuleDetail {
  readonly id: string;
  readonly title: string;
}

export function BadEffectPanel({
  ruleId,
  filterKeyword,
  items
}: {
  ruleId: string;
  filterKeyword: string;
  items: readonly RuleDetail[];
}) {
  const [visibleItems, setVisibleItems] = useState<readonly RuleDetail[]>([]);
  const [detail, setDetail] = useState<RuleDetail | null>(null);

  // 违规一：用 useEffect 同步纯派生状态，造成多余渲染与首帧空白闪烁
  useEffect(() => {
    setVisibleItems(items.filter((item) => item.title.includes(filterKeyword)));
  }, [items, filterKeyword]);

  // 违规二：遗漏 ruleId 依赖、未提供清理函数、未防过期响应覆盖
  useEffect(() => {
    fetch(`/api/rules/${ruleId}`)
      .then((res) => res.json())
      .then((data: RuleDetail) => setDetail(data));

    const timer = window.setInterval(() => {
      console.info('heartbeat', ruleId);
    }, 5000);
    // 违规三：未返回 clearInterval(timer)，卸载后定时器永久泄漏
    void timer;
  }, []);

  return (
    <div>
      <p>{visibleItems.length}</p>
      <p>{detail?.title}</p>
    </div>
  );
}
```

#### 例外与检查边界

- **布局同步场景**：当需要在浏览器绘制前同步读取 DOM 布局尺寸以避免视觉跳动（如测量 Tooltip 定位）时，可使用 `useLayoutEffect`，但仍须遵守完整依赖与清理要求，并注意 SSR 环境不执行 `useLayoutEffect`。
- **成熟请求库替代**：业务项目若采用 TanStack Query、SWR 或元框架服务端数据加载，应优先使用框架层缓存与取消机制，无需重复手写网络请求型 `useEffect`。
- **推荐级别说明**：本条定级为“推荐”，允许在遗留代码重构过渡期分步移除冗余 Effect，但新增代码中涉及外部订阅、定时器或异步竞态的清理不得省略。

- **对照测试**。直接打开 B，再从 A 切到 B 并让 A 晚到。两条路径在 B 成功前都只显示加载态，B 失败后用键盘重试，检查按钮焦点及错误消失。恢复草稿、切换主题、前进后退时统计保存请求，应为零。另在窄屏对照 SSR 与水合首帧，测量值只在挂载后出现。以上是本段正例的复核步骤，样板测试仅覆盖样板自身。
- **静态检查（`static`）**：本仓 `eslint.config.mjs` 已启用 `eslint-plugin-react-hooks` 7.1.1 的 `react-hooks/exhaustive-deps: 'warn'`（与本条【推荐】等级一致），并通过 `fixtures/lint/` 正反例 `.tsx` 夹具及 `examples/react-next/src/components/RuleChecklistClient.tsx` 生产路径探针验证。
- **真实浏览器样板与人工评审边界（`browser` / `manual`）**：`scripts/verify-examples.mjs` 在真实 Chromium 中运行 React 19 样板；静态规则无法识别“本可用渲染期派生替代的冗余 Effect”，也不能验证异步清理后是否正确防御了乱序写回，仍须通过单元/浏览器时序测试与人工评审核查。

#### 依据与边界

- FRAMEWORK · React Official Docs — You Might Not Need an Effect（2026-12-27）。React 19 官方指南明确指出 useEffect 用于连接并同步 React 之外的外部系统，纯数据派生应在渲染期直接计算，交互动作应放在事件处理器中，且外部同步应成对提供清理逻辑。 本条属于 React 架构与副作用治理建议，并非语言语法强制；复杂性能场景下可按需结合 useMemo、外部状态库或数据请求库降低手写 Effect 比例。
- TOOL · React Official Docs — eslint-plugin-react-hooks (rules-of-hooks & exhaustive-deps)（2026-12-27）。官方 eslint-plugin-react-hooks 的 react-hooks/exhaustive-deps 规则可静态核查 Effect 依赖数组是否遗漏闭包读取的响应式值。 exhaustive-deps 只能检查依赖是否齐全，无法判断某段逻辑是否本就不该写入 useEffect，也无法判断清理函数是否真正取消了外部订阅或阻止了过期响应写回。

#### 人工评审要点

- 核对每个 useEffect 是否确实在同步外部系统；凡是在 Effect 内仅根据 props/state 调用 setState 生成派生值的代码，应改为渲染期直接计算或以 key 重置子树
- 核对依赖数组是否完整包含 Effect 体内读取的所有响应式值，严禁使用 eslint-disable 注释跳过 react-hooks/exhaustive-deps
- 核对监听、定时器、第三方实例与异步请求类 Effect 是否均返回对称清理函数（含 AbortController 或局部 ignore 过期保护标志）
- 核对在 React StrictMode 下挂载 -> 清理 -> 重挂载循环中，不会出现重复监听器、泄露定时器或过期响应覆盖新状态

---

<a id="fe-react-004"></a>

### FE-REACT-004【强制】用组件类型和同级 key 界定 React 草稿的寿命

- **English**: Tie React draft state to component type and sibling keys
- **Summary**: Keep component types stable and key editable rows by persistent IDs. Decide what survives removal before resetting a subtree.
- **适用作用域**：宿主：browser / universal；阶段：authoring / client-runtime；语言：typescript / javascript（TypeScript 6.0 / ES2022+）；组件框架：React 19.x；场景：批量调价时插入、重排商品行或切换编辑对象
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-CMP-003`、`FE-CMP-004`、`FE-CMP-001`、`FE-REACT-003`、`FE-UX-002`

#### 正文规定

可编辑的同级行必须使用稳定、唯一的记录标识。在父组件外定义行组件，保持组件类型稳定。行内有多个控件时，把 `key` 放在 `map` 直接返回的组件或显式 `Fragment` 上。需要在切换记录时重置的局部状态，应限定在相应子树内。

先决定草稿能否随行消失。翻页或过滤会把行从树上移除。需要找回的草稿应提前按记录标识存到仍挂载的上层，或在离开前完成保存或确认。

#### 原因与典型错误后果

按位置复用会把甲商品备注留给刚插入的乙。每次父组件渲染都重新声明行组件，即使键没改，类型也变了。输入时组件反复挂载，可能丢失光标和未提交值。

#### 正例

此处只在当前列表内排序。SKU 是唯一且不可修改的库存编号。

```tsx
import { useState } from 'react';

function Note({ sku }: { sku: string }) {
  const [text, setText] = useState('');
  return (
    <label>
      {sku} 备注
      <input value={text} onChange={(event) => setText(event.target.value)} />
    </label>
  );
}

export function PriceNotes({ skus }: { skus: readonly string[] }) {
  // 列表容器语义由本组件提供（或注明由调用方提供），不要只返回裸数组
  return (
    <ul>
      {skus.map((sku) => (
        <li key={sku}>
          <Note sku={sku} />
        </li>
      ))}
    </ul>
  );
}
```

#### 反例

相同的行组件按下标复用（`Note` 定义承接正例）。向首行之前插入新商品后，旧备注仍留在第一个位置。

```tsx
function PriceNotes({ skus }: { skus: readonly string[] }) {
  return skus.map((sku, index) => <Note key={index} sku={sku} />);
}
```

#### 例外与检查边界

固定周一到周日的七个显示位置可以用位置表示。一个记录同时出现两次且拥有独立草稿时，应使用行实例的持久标识。键只需在同级唯一，不能靠相同键在两个父节点之间转移状态。

在 A 行输入“待核价”，在其前插入 B，再倒序。检查 A 仍显示这句话，B 为空。改变父组件的无关设置，核对输入节点没有被替换。再过滤掉 A 后恢复，按业务事先约定判断应清空还是找回（草稿上提与版本化处理见 `FE-CMP-004`，列表身份口径见 `FE-CMP-003`）。这些操作需在业务组件验证。`react/jsx-key`、`react/no-array-index-key` 类 lint 可静态拦截一部分无键/下标键，但本仓尚未为本条登记 checker 与成对夹具，故覆盖仍如实标 manual-only，登记后改 partial。

#### 依据与边界

- FRAMEWORK · React Learn — Preserving and Resetting State（2026-12-27）。React 按渲染树中的位置、组件类型和 key 关联状态。组件移出树后其本地状态会丢失。 只适用于 React 子树的状态身份，哪一层保留草稿由应用决定。

#### 人工评审要点

- 行组件是否在父组件外定义，键是否在显示顺序变化时保持稳定？

---

<a id="fe-react-005"></a>

### FE-REACT-005【强制】React 受控输入同步回写，耗时结果单独更新

- **English**: Update controlled React inputs synchronously and defer expensive results separately
- **Summary**: Keep text values defined, use checked for checkboxes and update the owner during onChange. Defer slow views without delaying the input itself.
- **适用作用域**：宿主：browser / universal；阶段：authoring / client-runtime；语言：typescript / javascript（TypeScript 6.0 / ES2022+）；组件框架：React 19.x；场景：异步回填的筛选栏、受控复选框和可复用输入组件
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-CMP-004`、`FE-REACT-004`、`FE-CMP-002`、`FE-ASYNC-001`

#### 正文规定

决定谁保存当前值。可编辑的受控文本框从首帧提供字符串 `value`，复选框提供布尔 `checked`，在 `onChange` 内同步接收 DOM 的新值。封装组件要把值和变更回调交给同一个拥有者。异步回填到达前若允许编辑，应按字段判断是否仍可覆盖（草稿冲突处理见 `FE-CMP-004`）。其他控件同理：`select`/`textarea` 用字符串 `value`，单选组用 `checked` 表达选中项；`file` 输入不可受控（浏览器不允许程序设置其值），只能读 `files` 并用 `key` 重置。逐键同步回写时父级不得在输入法组字期间变换值（如强制大写、去空格），否则会打断中文组字；变换应放到失焦或提交时。

把标准化、远端查重和慢列表更新从逐键回写中拆开。需要降低渲染优先级时，可让慢子树消费 `useDeferredValue` 的结果，配合能跳过重复渲染的组件边界。涉及请求次数和时序时另做去抖与过期保护。

#### 原因与典型错误后果

等待接口返回才回写，React 可能把 DOM 恢复为上次渲染的值。初始 `undefined` 后又传入字符串会切换控制模式。复选框的 `value` 表示表单提交值，不能说明勾选状态。

#### 正例

父级把关键字初始化为 `''`、缺货开关初始化为 `false`，将对应状态更新函数直接传给筛选栏。`useDeferredValue` 与 `SlowResultList`（已用 `memo` 包裹的慢子树）由父级模块导入/定义，此处为节选。

```tsx
type Filters = {
  query: string;
  setQuery: (query: string) => void;
  missing: boolean;
  setMissing: (checked: boolean) => void;
};

function StockFilters({ query, setQuery, missing, setMissing }: Filters) {
  // 耗时结果单独更新：输入框读同步的 query，慢列表读延迟值，逐键输入不被慢渲染阻塞
  const deferredQuery = useDeferredValue(query);
  const isStale = deferredQuery !== query;
  return (
    <>
      <label>
        品名
        <input value={query} onChange={(e) => setQuery(e.target.value)} />
      </label>
      <label>
        <input type="checkbox" checked={missing} onChange={(e) => setMissing(e.target.checked)} />
        只看缺货
      </label>
      <SlowResultList query={deferredQuery} missing={missing} aria-busy={isStale} />
    </>
  );
}
```

#### 反例

```tsx
<input
  aria-label="品名"
  value={query || undefined}
  onChange={(event) => {
    const next = event.target.value;
    setTimeout(() => setQuery(next), 300);
  }}
/>
```

#### 例外与检查边界

仅需提交时读取的文本框可用 `defaultValue` 配合表单读取。它只设置初值，不能用后来变化的默认值刷新当前编辑。只读字段可用 `readOnly` 明确表达意图。

延迟回填后连续输入、在中间插入字符、清空、用空格切换复选框。核对光标位置、父级值与提交内容，放行旧回填后编辑仍在。仅筛选结果变了无法证明受控输入契约正确。

#### 依据与边界

- FRAMEWORK · React DOM — &lt;input&gt;（2026-12-27）。受控文本框用字符串 value，复选框用布尔 checked。同一实例不能在受控与非受控之间切换。 React DOM 对原生 input 的要求。组件库可能另有明确的空值和事件协议。
- FRAMEWORK · React — useDeferredValue（2026-12-27）。useDeferredValue 可让慢视图稍后渲染，不减少每次输入产生的请求。 只有实测存在阻塞时才考虑延迟结果。

#### 人工评审要点

- 状态拥有者是否在输入事件内更新？是否从接口默认值覆盖了用户已改动的字段？

---

<a id="fe-react-006"></a>

### FE-REACT-006【参考】为慢组件使用 memo 前核对重新渲染的原因

- **English**: Profile slow React children before introducing memo
- **Summary**: Measure a representative interaction and compare render costs. Include function props in custom comparisons to avoid stale event closures.
- **适用作用域**：宿主：browser / universal；阶段：authoring / client-runtime；语言：typescript / javascript（TypeScript 6.0 / ES2022+）；组件框架：React 19.x；场景：订单大表格中频繁改变选中项，行渲染或自定义比较耗时
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-REACT-001`、`FE-PERF-002`、`FE-CMP-001`

#### 正文规定

先在接近生产的构建下记录一次筛选或切换选中行的耗时。若慢行经常收到相同输入，可缩小 props，将 `selectedId` 在父级转换为每行的 `selected`，传递已有的稳定处理函数，再评估 `memo`。

自定义比较返回 `true` 前要能证明输出和行为都等价，包含函数闭包。不应用深比较掩盖持续重建的对象。子组件自身的状态和所读 Context 变化仍能触发更新。

#### 原因与典型错误后果

两个工作区都有编号 17。若比较函数只看编号，切换工作区后点击同一行，旧回调可能继续打开旧工作区的订单。只数渲染次数看不出这个错误，也没计算比较自身的成本。

#### 正例

```tsx
import { memo } from 'react';

type RowProps = { id: string; selected: boolean; open: (id: string) => void };
function Row({ id, selected, open }: RowProps) {
  return (
    // aria-current 只在选中时传 "true"，未选不渲染该属性，避免 aria-current="false" 的含糊语义
    <button type="button" aria-current={selected ? 'true' : undefined} onClick={() => open(id)}>
      查看订单 {id}
    </button>
  );
}

const OrderRow = memo(Row);

// 父级须传稳定回调，否则 memo 形同虚设：open 用 useCallback 固定，或传已稳定的处理函数，
// 禁止在渲染中内联箭头函数逐行新建。节选：
// const open = useCallback((id: string) => navigate(id), [navigate]);
// rows.map((row) => <OrderRow key={row.id} id={row.id} selected={row.id === selectedId} open={open} />)
```

#### 反例

```tsx
const OrderRow = memo(Row, (a, b) => a.id === b.id && a.selected === b.selected);
```

#### 例外与检查边界

回调确实改变时，允许行重新渲染。若团队使用了 React Compiler 自动优化，先检查实际编译结果，再决定是否还需要手动 `memo`（本仓未登记 React Compiler 来源，此为工程提示）。

保持编号和选中态不变，依次传入记录到两个独立数组的回调。切换后点击一次，只有第二个数组应收到编号。再比较有无缓存的耗时与交互延迟。此项需要目标工程和代表性设备。

#### 依据与边界

- FRAMEWORK · React — memo（2026-12-27）。memo 默认用 Object.is 逐项比较 props。自定义比较须考虑函数，否则子组件可能一直使用旧闭包。 memo 是性能优化，不能依赖跳过渲染保证业务正确。

#### 人工评审要点

- 比较函数放过权限、回调、币种或地区变化时，渲染和点击结果还正确吗？

---
