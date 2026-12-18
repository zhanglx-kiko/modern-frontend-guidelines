<!-- AUTO-GENERATED FILE: 由 scripts/generate.mjs 从 handbook/ 唯一事实源确定性生成，请勿直接手工修改。 -->

# 06-07 组件数据流与 React 专项

> 本切片由《现代前端开发手册（凌霄版）v0.1.0》唯一事实源自动生成，可完全离线使用。本文件共收录 **5** 条正式规则。返回索引请见 [SKILL.md](../SKILL.md) 或速查表 [11-gate-dictionary.md](11-gate-dictionary.md)。

| 规则 ID | 等级 | 章节 | 标题 | 检查与覆盖 |
| :--- | :--- | :--- | :--- | :--- |
| `FE-CMP-001` | 【强制】 | 06 | 坚持单一权威状态源，可计算数据必须实时派生而非维护冗余副本 | 人工评审 |
| `FE-CMP-002` | 【推荐】 | 06 | 保持组件单一职责与单向数据流契约，优先复用既有基础组件 | 人工评审 |
| `FE-REACT-001` | 【强制】 | 07 | 保持 React 组件与自定义 Hook 渲染纯度 | 人工评审 |
| `FE-REACT-002` | 【强制】 | 07 | 遵守 React Hooks 调用位置规则并准确区分 React 19 use() 例外 | 静态检查 + 浏览器测试 + 人工评审（eslint-plugin-react-hooks `react-hooks/rules-of-hooks`） |
| `FE-REACT-003` | 【推荐】 | 07 | 仅在同步外部系统时使用 useEffect 并声明完整依赖与清理函数 | 静态检查 + 浏览器测试 + 人工评审（eslint-plugin-react-hooks `react-hooks/exhaustive-deps`） |

## 第 06 章 组件设计、状态管理与数据流

### FE-CMP-001【强制】坚持单一权威状态源，可计算数据必须实时派生而非维护冗余副本

- **English**: Maintain a single source of truth by deriving computable data instead of storing redundant state copies
- **Summary**: Store only minimal canonical state as the single source of truth and derive filtered lists, counts, selections, and validation flags reactively on demand across frameworks rather than syncing duplicate state copies.
- **适用作用域**：宿主：browser / universal；阶段：authoring / ssr / client-runtime / test；语言：typescript / javascript；场景：列表筛选、排序、统计计数与当前选中项关联状态；表单校验状态、购物车汇总金额与跨组件共享状态设计
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-REACT-003`、`FE-VUE-001`、`FE-ANG-001`、`FE-SVELTE-001`

#### 正文规定

1. **坚持单一权威状态源（Single Source of Truth）**：组件或状态模块只应存储**最小化、彼此正交的规范源状态**（例如原始列表 `items`、检索词 `query`、筛选等级 `level`、当前选中标识 `selectedId`）。
2. **凡可由现有状态或外部输入计算得到的数据，必须实时派生，禁止维护冗余副本状态**：
   - 筛选后的列表（`filteredItems`）、命中条数（`matchedCount`）、汇总金额（`totalPrice`）、是否全选（`isAllSelected`）、表单是否可提交（`canSubmit`）以及由 `selectedId` 对应的当前条目对象（`selectedItem`），均必须由源状态实时派生；
   - **禁止**把同一业务对象同时存放在列表数组与 `selectedItem` 两个独立可变状态中，也**禁止**利用 `useEffect`、`watch`、`effect()` 或 `$effect` 监听源状态变化后再手动 `setState` 同步一份派生副本。
3. **跨框架统一映射落地**：
   - **React 19**：在组件渲染体中直接计算（仅在实测存在高计算开销时以 `useMemo` 纯记忆化），对应专项条款见 `FE-REACT-003`；
   - **Vue 3.5+**：使用纯净无副作用的 `computed()`，对应专项条款见 `FE-VUE-001`；
   - **Angular 22**：使用惰性记忆化的 `computed()` Signal，对应专项条款见 `FE-ANG-001`；
   - **Svelte 5**：使用纯声明式 `$derived` / `$derived.by`，对应专项条款见 `FE-SVELTE-001`；
   - **原生 TypeScript / 通用 Store**：通过纯选择器函数（selector）按需从权威状态快照派生视图模型。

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

- **仅人工评审（`manual-only`）**：通用静态检查器无法跨框架自动判定某字段究竟是业务独立草稿还是可派生的冗余状态，因此本条在跨框架层标为 `manual-only`（各框架的具体反模式检查如 Vue `vue/no-side-effects-in-computed-properties` 见第 07–10 章专项规则）。
- **验证建议**：在状态模块单元测试中显式验证“源列表刷新后筛选视图、统计数与选中项详情始终保持一致”，无需手工调用额外的同步方法。

#### 人工评审要点

- 核查状态结构中是否同时存储了源集合与可计算副本（如同时存 items 与 filteredItems、filteredCount、selectedItem 整对象副本）
- 核查选中项是否仅保存唯一标识（selectedId）并在读取时从源集合实时查出，避免源列表刷新后详情展示过期副本
- 核查是否存在用 useEffect / watch / effect / $effect 监听某状态变更并立刻 setState 写入派生值的反模式
- 核查派生计算函数是否保持纯净无副作用，避免在 getter 或派生计算中修改源状态或发起请求

---

### FE-CMP-002【推荐】保持组件单一职责与单向数据流契约，优先复用既有基础组件

- **English**: Keep components focused with unidirectional data flow contracts and reuse existing base components
- **Summary**: Design components around a single clear responsibility with explicit unidirectional input/output contracts, never mutate parent-owned props in place, and reuse existing base UI components before introducing parallel wrappers.
- **适用作用域**：宿主：browser / universal；阶段：authoring / ssr / client-runtime / test；语言：typescript / javascript / html；场景：展示型基础组件与业务容器组件分层设计；组件 Props/事件契约定义、基础组件库复用与 AI 协作新增页面模块
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-CMP-001`、`FE-ARCH-001`、`FE-AGT-002`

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
4. **来源效力界定**：本条引用 `vue-style-guide` 作为 Vue 生态下单向 `props`/`emits` 契约的框架级佐证（`FRAMEWORK`）；跨框架组件单一职责分层与基础组件优先复用原则属于凌霄版自主工程实践（`LX`），不冒充语言或跨框架统一标准。

**用一个真实任务决定复用范围。** 接到“给详情页加删除确认”时，先找列表页已有弹窗，核对标题关联、危险动作、等待中防重、失败保留和关闭还焦。只差按钮文字时传入文案。需要不同权限或批量部分成功时，把业务分支放在调用方。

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
    if (elements.input.value !== input.query) {
      elements.input.value = input.query;
    }
    elements.input.disabled = Boolean(input.disabled);
    elements.resetButton.disabled = Boolean(input.disabled);

    for (const btn of elements.levelButtons) {
      const level = btn.dataset.level;
      btn.setAttribute('aria-pressed', String(level === input.activeLevel));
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

#### 人工评审要点

- 核查组件是否存在直接修改父级传入 props 或原地修改父级对象嵌套字段（如 props.filter.level = ...）的行为
- 核查新增展示组件是否将远程请求、路由跳转或全局存储读写耦合进底层 UI 原语，导致组件无法独立测试与复用
- 核查新增按钮、输入框、筛选条、空态卡片或弹窗前，是否已检索仓库既有基础组件并优先复用，避免平行封装相似组件
- 核查组件对外接口（props/inputs 与 events/callbacks）是否精简明确、语义单一，避免透传含糊的万能 config 对象

---

## 第 07 章 React 专项

### FE-REACT-001【强制】保持 React 组件与自定义 Hook 渲染纯度

- **English**: Keep React components and custom Hooks pure during rendering
- **Summary**: Keep React function components and custom Hooks idempotent and side-effect free during render: never mutate props, state, or external variables in place, and move external side effects to event handlers or Effects.
- **适用作用域**：宿主：browser / node / universal；阶段：authoring / ssr / hydration / client-runtime；语言：typescript / javascript（TypeScript 6.0 / ES2022+）；组件框架：React 19.x；场景：React 函数组件渲染逻辑与派生值计算；自定义 Hook（use\*）参数转换、派生封装与渲染期逻辑
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-CMP-001`、`FE-REACT-002`、`FE-REACT-003`

#### 正文规定

1. **渲染必须幂等（Idempotent）**：对于相同的 `props`、`state` 与 `context` 输入，React 函数组件与自定义 Hook 每次执行渲染都**必须返回等价的结果**，不得依赖随调用次数飘移的隐藏可变状态。
2. **禁止在渲染期间直接修改既有数据**：
   - 禁止原地修改传入的 `props` 对象或数组（如 `props.items.sort()`、`props.filter.keyword = ''`）；
   - 禁止直接修改当前 `state` 对象或嵌套字段后再传给 `setState`，必须构造新的不可变引用；
   - 禁止在 JSX 元素创建后继续修改其 `props` 对象，也不得修改已传递给自定义 Hook 的外部对象参数。
3. **禁止在渲染期间执行外部副作用**：不得在组件函数体或自定义 Hook 顶层直接发起网络请求、修改真实 DOM、`document.title`、写入 `localStorage`、注册定时器或修改模块级可变变量。所有外部副作用必须移入事件处理函数（由用户交互触发）或 `useEffect`（同步外部系统）。
4. **禁止在渲染期间以 `ref.current` 驱动渲染输出**：`ref` 是脱离 React 渲染数据流的逃生舱，渲染函数体不得读取或改写会影响 JSX 输出的 `ref.current` 值。

#### 正例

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
  const sortedItems = items.toSorted((a, b) => a.priority - b.priority);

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
            <button type="button" onClick={() => handleToggleSelect(item.id)}>
              {item.title} ({badgeById.get(item.id)}) {isSelected ? '[已选]' : ''}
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
  document.title = `规则总数：${items.length}`;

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

- **当前校验状态（`manual-only`）**：本仓库在隔离样板 `examples/react-next/`（React `19.3.1` + Next.js `16.5.2`）中实践纯渲染派生，但根仓未启用 React Compiler 自动纯度检查，本条在全仓范围仍以人工代码评审与 `<StrictMode>` / 样板行为测试为主。
- **下游工程补充手段与覆盖边界**：下游 React 19 工程应在开发态启用 `<StrictMode>` 主动暴露双重渲染下的非幂等缺陷，并可按需接入 React Compiler / `eslint-plugin-react-hooks` 的纯度相关规则做静态辅助；但静态分析难以识别跨多层辅助函数间接修改入参或深层对象引用的行为，仍需结合不可变类型约束（`readonly`）、单元测试与人工评审兜底。

#### 人工评审要点

- 核对组件函数体与自定义 Hook 顶层是否对 props、state 数组或对象调用 sort/reverse/splice/push 或直接属性赋值
- 核对渲染期间是否存在网络请求、DOM 读写、document.title 变更、定时器注册或模块级可变变量自增等外部副作用
- 核对是否在渲染期间读取或写入 ref.current 作为界面输出依据，导致并发中断重启或 StrictMode 双重渲染时输出不一致
- 核对开发环境下开启 <StrictMode> 时，同一批输入渲染两次是否得到完全一致的界面输出与状态

---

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
   - 当 `use()` 读取 `Promise` 时，外层必须有 `<Suspense>` 与 Error Boundary 兜底，且不得在客户端渲染函数内每次无缓存地重新 `new Promise` / `fetch()` 后直接传给 `use()`。
4. **保持规范命名**：自定义 Hook 必须以 `use` 加大写字母命名（如 `useRuleFilter`）；内部不调用任何 Hook 或 `use()` 的纯工具函数不得以 `use` 开头命名。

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
      <button type="button" onClick={() => setExpanded((prev) => !prev)}>
        {expanded ? '收起' : '展开'}
      </button>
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

- **传统 Hooks 无例外**：`useState`、`useEffect`、`useMemo`、`useCallback`、`useRef`、`useContext` 及一切自定义 Hook 不接受任何“条件调用”或“循环调用”豁免；需要按条件启用 Hook 时，必须拆出独立子组件进行条件渲染。
- **React 19 `use()` 仅放宽条件与循环约束**：不放宽“必须在组件/自定义 Hook 内调用”的约束，也不适用于早于 React 19 的版本（React 18 及更早版本不存在 `use()` API）。
- **跨框架不适用**：Vue Composables、Svelte Runes 或 Angular Signals 拥有各自的上下文绑定规则，不得将本条机械套用到非 React 项目。

- **静态检查（`static`）**：本仓 `eslint.config.mjs` 已启用 `eslint-plugin-react-hooks` 7.1.1 的 `react-hooks/rules-of-hooks: 'error'`，并通过 `fixtures/lint/` 正反例 `.tsx` 夹具及 `examples/react-next/src/components/RuleChecklistClient.tsx` 生产路径内存探针验证。
- **真实浏览器样板与人工评审边界（`browser` / `manual`）**：`scripts/verify-examples.mjs` 在真实 Chromium 中验证 React 19 + Next.js 16 样板交互；静态规则依赖组件与 `use*` 命名约定，无法证明传入 `use(promise)` 的 Promise 是否在渲染期被重复创建或外包 `<Suspense>` 与 Error Boundary，这些边界仍须组件/浏览器测试与人工评审核验。

#### 人工评审要点

- 核对所有传统 Hook（useState/useEffect/useMemo/useRef/useContext 及自定义 use* Hook）是否均位于组件或自定义 Hook 顶层，未出现在 if/else、早退 return 之后、循环、try/catch 或事件回调中
- 核对使用 React 19 use(resource) 时，是否仍位于 React 函数组件或自定义 Hook 内部，且未误将传统 Hook 一并放入条件分支
- 核对向 use(promise) 传入的 Promise 是否在渲染外部创建或缓存，且外层具备 <Suspense> 与 Error Boundary 承接挂起与拒绝
- 核对不调用任何 Hook 的普通工具函数是否避免了误用 use 前缀命名，以免误导静态检查器与协作者

---

### FE-REACT-003【推荐】仅在同步外部系统时使用 useEffect 并声明完整依赖与清理函数

- **English**: Use useEffect only to synchronize with external systems with exhaustive dependencies and cleanup
- **Summary**: Use effects for external synchronization, derive values during render and submit writes from event handlers. Isolate detail state by record, declare all reactive dependencies and clean up pending work.
- **适用作用域**：宿主：browser / universal；阶段：authoring / client-runtime；语言：typescript / javascript（TypeScript 6.0 / ES2022+）；组件框架：React 19.x；场景：订阅浏览器 DOM 事件、定时器、WebSocket 与第三方非 React 组件实例；根据 Props/State 变化同步拉取外部数据并在卸载或切换时清理
- **验证与门禁**：静态检查 + 浏览器测试 + 人工评审（eslint-plugin-react-hooks `react-hooks/exhaustive-deps`）（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-CMP-001`、`FE-ASYNC-001`、`FE-PERF-003`、`FE-REACT-001`、`FE-SSR-001`

#### 正文规定

1. **严格限定 `useEffect` 的使用动机**：仅当组件需要与 React 之外的**外部系统**保持同步时（例如浏览器全局事件、定时器、WebSocket、`IntersectionObserver`、第三方非 React DOM 组件、基于当前展示参数的网络订阅或拉取），才应编写 `useEffect`。
2. **禁止用 `useEffect` 替代纯派生计算或事件响应**：
   - 可由现有 `props` 与 `state` 直接推导的值，应在渲染期间直接计算（开销显著时使用 `useMemo`），不得额外维护一份冗余 `state` 再用 `useEffect` 同步写入；
   - 由用户点击、提交等显式交互引发的动作应写在对应事件处理函数中，不得通过“事件里改一个状态 -> `useEffect` 里监听它去发请求”绕远路；
   - 切换目标实体需要重置子表单状态时，优先通过变更子组件 `key` 重置实例，而非在 `useEffect` 中批量手动重置字段。
3. **声明完整、诚实的依赖数组**：Effect 体内读取的所有响应式值（`props`、`state` 以及组件体内派生的变量和函数）都**必须**如实列入依赖数组。禁止通过 `eslint-disable` 屏蔽 `react-hooks/exhaustive-deps` 来“让它只在挂载时运行一次”；若依赖触发了预期外的重跑，应通过函数式更新 `setState((prev) => ...)`、将常量或纯函数移出组件、或在 Effect 内部声明局部函数等方式重构代码。
4. **始终返回对称清理函数**：凡是注册监听器、定时器、观察者、第三方实例或发起异步请求的 `useEffect`，都必须返回清理函数（`return () => { ... }`）撤销注册或通过 `AbortController` 与局部 `cancelled` 标志阻断过期响应写回（协同遵守 `FE-ASYNC-001` 与 `FE-PERF-003`）。

#### 正例

列表和视口监听保留在外层。把 `key` 放在随记录切换而重置的详情子树上，避免先画出旧记录再等 Effect 清空它。若子树还包含未提交的草稿，应先按业务约定保留或确认舍弃，不能靠换键静默丢弃。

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

#### 人工评审要点

- 核对每个 useEffect 是否确实在同步外部系统；凡是在 Effect 内仅根据 props/state 调用 setState 生成派生值的代码，应改为渲染期直接计算或以 key 重置子树
- 核对依赖数组是否完整包含 Effect 体内读取的所有响应式值，严禁使用 eslint-disable 注释跳过 react-hooks/exhaustive-deps
- 核对监听、定时器、第三方实例与异步请求类 Effect 是否均返回对称清理函数（含 AbortController 或局部 ignore 过期保护标志）
- 核对在 React StrictMode 下挂载 -> 清理 -> 重挂载循环中，不会出现重复监听器、泄露定时器或过期响应覆盖新状态

---
