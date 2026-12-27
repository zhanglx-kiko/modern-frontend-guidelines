---
id: FE-CMP-001
titleZh: 坚持单一权威状态源，可计算数据必须实时派生而非维护冗余副本
titleEn: Maintain a single source of truth by deriving computable data instead of storing redundant state copies
summaryEn: Store only minimal canonical state as the single source of truth and derive filtered lists, counts, selections, and validation flags reactively on demand across frameworks rather than syncing duplicate state copies.
level: 强制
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
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 列表筛选、排序、统计计数与当前选中项关联状态
    - 表单校验状态、购物车汇总金额与跨组件共享状态设计
sources:
  - key: react-choosing-state-structure
    basis: 'React 官方文档 Choosing the State Structure 明确指出应避免冗余状态（Avoid redundant state）与重复对象副本（Avoid duplication in state）：凡是可由 props 或既有 state 直接计算得出的值应于渲染阶段派生，选中项应存 ID 而非整对象副本。'
    boundary: '属于 React 框架官方文档佐证（FRAMEWORK），具体到渲染期直接计算或 useMemo 缓存语法仅适用于 React；跨框架统一抽象归属凌霄版 LX 工程原则。'
  - key: vue-computed-guide
    basis: 'Vue.js 官方文档 Computed Properties 规定依赖响应式源状态的数据应通过无副作用的 computed getter 派生，避免手动维护另一份 ref 并用侦听器同步拷贝。'
    boundary: '属于 Vue 3.5+ 框架官方文档佐证（FRAMEWORK），用于说明 Vue 体系下的标准派生原语。'
  - key: angular-signals-guide
    basis: 'Angular 官方文档 Signals Overview 说明应以最小可写 signal 作为源状态，通过惰性且带记忆化的 computed() signal 派生只读计算状态，而非在 effect() 中写回副本 signal。'
    boundary: '属于 Angular 22.x 框架官方文档佐证（FRAMEWORK），用于说明 Signals 体系下的标准派生原语。'
  - key: svelte-runes-derived
    basis: 'Svelte 5 官方文档 $derived & Runes 说明应使用无副作用的 $derived / $derived.by 声明式派生值，而非用 $effect 手动把变更同步进冗余 $state。'
    boundary: '属于 Svelte 5 Runes 官方文档佐证（FRAMEWORK），不适用于 Svelte 4 旧版 $: 反应式语句的混用场景。'
  - key: lx-engineering-policy
    basis: '凌霄版将 React、Vue、Angular、Svelte 及原生状态机共同遵循的“最小规范状态 + 实时纯派生”提炼为第 06 章跨框架强制条款，从架构源头消除多份状态不同步导致的数据漂移与幽灵渲染。'
    boundary: '允许在实测性能瓶颈处使用各框架纯记忆化派生原语，也允许表单草稿按明确编辑生命周期初始化本地副本，禁止以副作用监听偷偷同步可计算副本。'
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: '判断某份状态是必要的权威源状态还是可由其他状态/输入派生的冗余副本依赖领域建模语义，静态工具无法通用识别，须通过架构与代码评审及状态联动单元测试核验。'
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 核查状态结构中是否同时存储了源集合与可计算副本（如同时存 items 与 filteredItems、filteredCount、selectedItem 整对象副本）
    - 核查选中项是否仅保存唯一标识（selectedId）并在读取时从源集合实时查出，避免源列表刷新后详情展示过期副本
    - 核查是否存在用 useEffect / watch / effect / $effect 监听某状态变更并立刻 setState 写入派生值的反模式
    - 核查派生计算函数是否保持纯净无副作用，避免在 getter 或派生计算中修改源状态或发起请求
exceptions:
  allowed: true
  summary: '表单本地编辑草稿（明确与上游初始值解耦）以及经实测剖析确需缓存的重型纯计算（采用框架官方记忆化派生原语）属于合理例外，但禁止用副作用同步冗余副本。'
  conditions:
    - '表单编辑态需要独立保存用户未提交草稿时，允许将父级 initialValue 拷贝为本地可编辑状态（命名须明确带 initial/default 前缀并通过重置键或显式重置函数控制生命周期），提交后再写回权威源'
    - '实测性能剖析证明某派生计算耗时高且上游高频变化时，应采用各框架官方纯记忆化派生原语（Vue computed、Angular computed、Svelte $derived、React useMemo 或纯 selector 缓存），禁止手写副作用同步副本'
  approvalAndVerification: '状态模型评审须核对每项可写状态的唯一归属；若引入草稿副本或记忆化缓存，须在单元测试中验证上游数据更新或重置后不发生状态漂移。'
relatedRules:
  - FE-REACT-003
  - FE-VUE-001
  - FE-ANG-001
  - FE-SVELTE-001
  - FE-CMP-003
  - FE-CMP-004
  - FE-CMP-005
keywords:
  zh:
    - 单一权威状态源
    - 派生状态
    - 冗余状态
    - 状态漂移
    - computed
    - 单向状态模型
  en:
    - single source of truth
    - derived state
    - redundant state
    - state drift
    - computed state
    - minimal state
---

## 正文规定

1. **坚持单一权威状态源（Single Source of Truth）**：组件或状态模块只应存储**最小化、彼此正交的规范源状态**（例如原始列表 `items`、检索词 `query`、筛选等级 `level`、当前选中标识 `selectedId`）。
2. **凡可由现有状态或外部输入计算得到的数据，必须在读取时派生、不维护冗余副本状态**（Vue/Angular `computed` 为惰性求值，读取时才重算，不要理解成立即重算）：
   - 筛选后的列表（`filteredItems`）、命中条数（`matchedCount`）、汇总金额（`totalPrice`）、是否全选（`isAllSelected`）、表单是否可提交（`canSubmit`）以及由 `selectedId` 对应的当前条目对象（`selectedItem`），均必须由源状态派生；
   - **禁止**把同一业务对象同时存放在列表数组与 `selectedItem` 两个独立可变状态中，也**禁止**利用 `useEffect`、`watch`、`effect()` 或 `$effect` 监听源状态变化后再手动 `setState` 同步一份派生副本。
3. **跨框架统一映射落地**：
   - **React 19**：在组件渲染体中直接计算（仅在实测存在高计算开销时以 `useMemo` 纯记忆化；注意 `useMemo` 只是性能提示，React 可能丢弃其缓存、重新计算，派生函数本身须便宜到可重算且结果不能依赖缓存命中，需要保证性缓存时另建真正的缓存层），对应专项条款见 `FE-REACT-003`；
   - **Vue 3.5+**：使用纯净无副作用的 `computed()`，对应专项条款见 `FE-VUE-001`；
   - **Angular 22**：使用惰性记忆化的 `computed()` Signal，对应专项条款见 `FE-ANG-001`；
   - **Svelte 5**：使用纯声明式 `$derived` / `$derived.by`，对应专项条款见 `FE-SVELTE-001`；`$derived` 可被临时覆写的写法不属于本条推荐路径，覆写即重新引入副本同步问题；
   - **原生 TypeScript / 通用 Store**：通过纯选择器函数（selector）按需从权威状态快照派生视图模型。

**先确认派生所需的数据是否齐全。** 本地拥有全部订单时可由筛选结果求条数。服务端只返回当前页时，`rows.length` 只能表示本页条数。查询总数、权限判定和结算价等要保留权威结果及其适用条件，不能从局部数据猜测。

## 原因与典型错误后果

一旦在多处保存同一份业务事实的副本，系统就必须在每一条更新路径（新增、删除、批量刷新、过滤、排序、清空、错误恢复）手工保持副本同步。随着功能迭代，必然出现遗漏路径并引发难以复现的缺陷：

- **状态漂移（State Drift）**：后端刷新了 `rules` 列表更新了某条规则的标题或约束等级，但 `selectedRule` 存的是旧对象副本，导致左侧列表显示新标题、右侧详情仍展示旧内容；
- **多余渲染与时序闪烁**：用副作用钩子把 `query` 同步到 `filteredRules` 状态，会先以旧的 `filteredRules` 渲染一帧（产生错误空态或闪烁），再触发第二次渲染才显示新结果；
- **状态同步死循环**：两个彼此互为副本的状态在副作用里互相写回，极易触发无限重渲染或竞态覆盖。

## 正例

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

  // 选中详情从全量 rules 派生：被筛选掉后详情仍可保留，是否保留由产品定义；
  // 这与批量操作目标不同——批量目标只算可见行（见 FE-CMP-003），筛掉即不计入。
  // 若产品要求筛掉即清空详情，在筛选变化时清 selectedRuleId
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

## 反例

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

## 例外与不适用条件

- **表单本地编辑草稿**：用户正在编辑尚未提交的表单时，父级传入的初始数据（如 `initialDraft`）代表“编辑起点”而非实时镜像；此时维护本地可编辑副本并在保存时回写权威源属于合理设计，但须以明确命名（`initial*` / `default*`）和受控重置机制界定边界。
- **高开销纯派生缓存**：若经性能剖析确认某派生计算（如对数万行数据建倒排索引）确实造成交互掉帧，应优先使用框架官方记忆化派生原语（`computed`、`$derived`、`useMemo`），而不是将派生结果降级为靠副作用手动同步的可变副本状态。其中 Vue/Angular `computed` 与 `$derived` 是语义缓存，React `useMemo` 不是：其缓存可能被丢弃，不得依赖它跳过计算来保证正确性或性能下限。

## 检查方式与覆盖边界

把全量 56 项换成服务器返回的末页 6 项。页面应区分本页 6 项与总计 56 项。如果协议没有返回总数，则显示已知范围或下一页状态。

- **仅人工评审（`manual-only`）**：通用静态检查器无法跨框架自动判定某字段究竟是业务独立草稿还是可派生的冗余状态，因此本条在跨框架层标为 `manual-only`（各框架的具体反模式检查如 Vue `vue/no-side-effects-in-computed-properties` 见第 07–10 章专项规则）。
- **验证建议**：在状态模块单元测试中显式验证“源列表刷新后筛选视图、统计数与选中项详情始终保持一致”，无需手工调用额外的同步方法。
