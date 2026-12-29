---
id: FE-SVELTE-001
titleZh: '在 Svelte 5 Runes 模式下使用 $state 与纯净 $derived 建模并禁止混用旧版 $:'
titleEn: 'Model reactive state with $state and pure $derived in Svelte 5 Runes mode without mixing legacy $: syntax'
summaryEn: 'Use Svelte 5 Runes ($state, $props, and pure side-effect-free $derived/$derived.by) for reactive state and derivations, and never mix Runes with legacy Svelte 4 $: reactive statements or export let in the same component.'
level: 强制
chapter: '10'
domain: SVELTE
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - browser
    - node
    - universal
  phases:
    - authoring
    - build
    - ssr
    - hydration
    - client-runtime
  languages:
    - typescript
    - javascript
  languageVersion: TypeScript 6.0 / ES2022+
  frameworks:
    - name: Svelte
      version: '5.x'
  metaFrameworks: []
  scenarios:
    - Svelte 5 Runes 模式组件的本地响应式状态、属性与派生值声明
    - 跨组件共享响应式模块（.svelte.ts / .svelte.js）及从 Svelte 4 渐进迁移
sources:
  - key: svelte-runes-derived
    basis: 'Svelte 5 官方 $derived 与 Runes 文档明确要求 $derived / $derived.by 表达式保持纯净无副作用，且组件启用 Runes 模式后不再允许使用旧版 $: 反应式语句与 export let。'
    boundary: '适用于 Svelte 5 Runes 模式组件及 .svelte.ts / .svelte.js 模块；尚未迁移的存量 Svelte 4 旧模式组件须整文件保持单一模式，不得在同一文件内混写两套响应式语义。'
  - key: svelte-callback-props
    basis: Runes 下使用回调属性。createEventDispatcher 在 Svelte 5 中已弃用。
    boundary: 弃用不等于编译器禁止。是否迁移已有组件由项目确定。
  - key: svelte-state-raw
    basis: 大批只读数据可按整体赋值的方式组织。
    boundary: 不把 raw 当作对象冻结，取舍见 FE-SVELTE-005。
  - key: lx-engineering-policy
    basis: '凌霄版要求新写 Svelte 5 组件统一采用 Runes 模式与纯净派生，对旧版 Svelte 4 存量代码实行按组件粒度的整体迁移策略。'
    boundary: '属于团队渐进迁移与架构一致性约束，不强求一次性全仓重写未触及的存量旧模式组件。'
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: '当前手册基线将本条登记为人工代码评审与行为核验；下游 Svelte 5 工程应开启编译器 runes 模式校验与 svelte-check，同时结合评审确认 $derived.by 内部无隐蔽状态写入或外部副作用。'
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - '核对所有新建及已迁移 Svelte 5 组件是否统一使用 $props()、$state 与 $derived/$derived.by，未与 export let、$: 或 $$props 混用'
    - '核对每个 $derived 与 $derived.by 回调是否纯净无副作用，无修改外部 $state、无网络请求、无 DOM 变更，也未原地排序源数组'
    - '核对大体积只读或整体替换型数据结构（如大列表、不可变表格快照）是否按需使用 $state.raw 避免不必要的深层代理开销'
    - '核对存量 Svelte 4 迁移 PR 是否做到单组件完整迁移，不存在半迁移状态或遗留失效 $: 块'
exceptions:
  allowed: true
  summary: '存量未迁移的 Svelte 4 组件允许在过渡期整文件维持旧模式，但严禁在同一组件内混用 Runes 与旧版语法，也严禁在 $derived 中执行状态写入。'
  conditions:
    - '尚未安排重构的存量 Svelte 4 组件在未开启全局 compilerOptions.runes: true 时可整文件保持 export let 与 $: 旧语法，直至按组件粒度完整迁移为 Runes'
    - '当某个派生值需要在局部被临时覆写且在上游依赖变更时自动重新计算时，Svelte 5.25 起允许在外部事件中对可写 $derived 重新赋值（低于 5.25 的锁定版本不可用），但 $derived 自身的计算表达式仍必须纯净无副作用'
  approvalAndVerification: '存量旧模式组件的保留范围须在仓库迁移清单中登记；已迁移组件须通过 svelte-check 与组件行为测试验证无 state_unsafe_mutation 报错。'
relatedRules:
  - FE-CMP-001
  - FE-SVELTE-002
keywords:
  zh:
    - Svelte 5 Runes
    - '$state响应式状态'
    - '$derived纯净派生'
    - '禁止混用$:'
    - 存量迁移边界
    - state_unsafe_mutation
    - 混着用
    - 旧写法
  en:
    - svelte 5 runes
    - '$state'
    - '$derived'
    - legacy reactive statements
    - runes mode boundary
    - pure derivation
---

## 正文规定

1. **统一采用 Svelte 5 Runes 建模状态与派生**：
   - 新建与已迁移的 Svelte 5 组件用 `$props()` 声明输入。组件与 `.svelte.ts` / `.svelte.js` 响应式模块使用 `$state` 或 `$state.raw` 管理源状态，用 `$derived(expr)` 或 `$derived.by(() => { ... })` 表达派生值。普通模块不能调用组件专属的 `$props()`。
2. **保持 `$derived` / `$derived.by` 纯净无副作用**：
   - `$derived` 与 `$derived.by` 内部**严禁**修改任何其他 `$state` 变量（Svelte 5 运行期会主动抛出 `state_unsafe_mutation` 错误）、发起异步请求、修改 DOM 或原地变更上游数组/对象（如 `items.sort()`）；
   - 需要排序、反转或分组时，必须先基于副本（如 `[...items].sort(...)`）计算并返回新派生值。
3. **严格区分 Runes 模式与旧版模式边界，禁止混用**：
   - 在 Svelte 5 中，一旦组件使用了任意 Rune（`$state`、`$derived`、`$props`、`$effect` 等）或在工程配置开启 `compilerOptions: { runes: true }`（SvelteKit 3 已移除 `svelte.config.js`，写在 `vite.config` 的 `sveltekit()` 插件选项里；非 Kit 的纯 Vite 项目写在 `svelte.config.js` 或 `svelte()` 插件选项里，不要把 Kit 3 项目引向已失效的配置文件），该组件即进入 **Runes 模式**；
   - **严禁**在同一组件内混用 Runes 与 Svelte 4 旧版语法（`export let`、`$: ...` 反应式语句、`$$props`、`$$restProps`）。`createEventDispatcher` 在 Svelte 5 已弃用，凌霄版新组件使用回调属性。这项选择与编译器禁止 `$:` 的性质不同。
   - 对存量 Svelte 4 组件执行渐进迁移时，必须以**单组件完整迁移**为最小交付单位，禁止半迁移混写。

## 原因与典型错误后果

Svelte 4 的 `$:` 依赖编译期静态语法分析，仅在 `.svelte` 文件顶层生效，容易因间接函数调用丢失依赖追踪，且在对象属性修改与条件执行时语义隐晦。Svelte 5 的 Runes（`$state` / `$derived`）改用细粒度运行期信号图，具备跨 `.svelte.ts` 文件复用、懒计算与精确追踪能力。

若混用两套模式或破坏 `$derived` 纯度，会导致：

- **编译失败与语义冲突**：在 Runes 模式组件里书写 `$:` 或 `export let` 会直接触发 Svelte 5 编译器错误，导致构建中断或团队心智分裂；
- **运行期 `state_unsafe_mutation` 崩溃**：在 `$derived` 计算过程中写入其他信号可能触发运行期异常。反例中更早发生的语法错误会阻止执行，应单独移除旧语法并读取派生值，再核查运行时错误；
- **静默污染上游数据源**：在 `$derived` 内调用 `rules.sort(...)` 原地改写 `$state` 数组会触发多余依赖失效甚至引发渲染死循环。

## 正例

```svelte
<script lang="ts">
  interface RuleSummary {
    readonly id: string;
    readonly title: string;
    readonly priority: number;
  }

  interface Props {
    rules: readonly RuleSummary[];
    onSelect: (ruleId: string) => void;
  }

  // 合规：统一采用 Svelte 5 Runes ($props / $state / $derived / $derived.by)
  let { rules, onSelect }: Props = $props();
  let keyword = $state('');
  let sortAsc = $state(true);

  const normalizedKeyword = $derived(keyword.trim().toLowerCase());

  // 合规：$derived.by 保持纯净无副作用，使用不可变副本排序
  const visibleRules = $derived.by(() => {
    const filtered = rules.filter((item) =>
      item.title.toLowerCase().includes(normalizedKeyword)
    );
    return filtered.sort((a, b) =>
      sortAsc ? a.priority - b.priority : b.priority - a.priority
    );
  });
</script>

<section>
  <label>筛选规则<input type="search" bind:value={keyword} /></label>
  <button type="button" onclick={() => (sortAsc = !sortAsc)}>
    排序：{sortAsc ? '升序' : '降序'}（共 {visibleRules.length} 条）
  </button>
  <ul>
    {#each visibleRules as rule (rule.id)}
      <li>
        <button type="button" onclick={() => onSelect(rule.id)}>{rule.title}</button>
      </li>
    {/each}
  </ul>
</section>
```

## 反例

```svelte
<script lang="ts">
  interface MutableRule {
    id: string;
    title: string;
    priority: number;
  }

  // 违规一：同一组件混用 Svelte 4 旧版 export let 与 Svelte 5 $state Runes
  export let rules: MutableRule[] = [];

  let keyword = $state('');
  let computeCount = $state(0);

  // 违规二：在已启用 Runes 的组件中继续书写旧版 $: 反应式语句
  $: filteredLegacy = rules.filter((item) => item.title.includes(keyword));

  // 违规三：$derived.by 中原地修改入参数组并写入外部 $state（触发 state_unsafe_mutation）
  const impureRules = $derived.by(() => {
    computeCount += 1;
    return rules.sort((a, b) => a.priority - b.priority);
  });
</script>

<p>{filteredLegacy.length} / {impureRules.length} / {computeCount}</p>
```

## 例外与不适用条件

- **渐进迁移期间的存量 Svelte 4 组件**：从 Svelte 4 升级到 Svelte 5 的大型存量项目，在未全局强制 `compilerOptions.runes: true` 的过渡阶段，允许尚未改动的旧组件整文件维持 `export let` 与 `$:` 旧模式；一旦修改该组件引入任意 Rune，必须同步完成整文件迁移。
- **不适用非 Svelte 5 版本**：停留在 Svelte 4 的历史仓库不存在 Runes 语法，应按 Svelte 4 官方文档维护并单独制定升级计划。

## 检查方式与覆盖边界

- **当前校验状态（`manual-only`）**：本仓库在隔离依赖子项目 `examples/svelte-kit/`（Svelte `5.61.1` + SvelteKit `3.5.2`）中接入了 `svelte-check@4.8.1` 与 `eslint-plugin-svelte@3.24.1` 并通过 `scripts/verify-examples.mjs` 验收；根仓默认 `npm run lint` 不直接检查 `.svelte` 文件，全仓基线仍以人工评审与子项目门禁结合落实。
- **下游工程补充手段与覆盖边界**：下游 Svelte 5 工程应视迁移进度开启 `compilerOptions: { runes: true }`、运行 `svelte-check` 并接入 `eslint-plugin-svelte`；编译器可拦截语法混用，运行时可能拒绝派生过程中的信号写入，但难以静态识别通过外部工具函数触发的隐蔽副作用或原地数组排序，仍需结合单元测试与代码评审兜底。
