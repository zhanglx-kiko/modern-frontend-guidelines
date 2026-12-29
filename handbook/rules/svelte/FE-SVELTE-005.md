---
id: FE-SVELTE-005
titleZh: 大批只读数据可用 $state.raw 并整体替换
titleEn: Use $state.raw for measured bulk reads with replacement updates
summaryEn: Use raw state for replace-only snapshots when proxy overhead matters. Keep frequently edited fields reactive and reassign the container on changes.
level: 参考
chapter: '10'
domain: SVELTE
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - browser
    - universal
  phases:
    - authoring
    - client-runtime
  languages:
    - typescript
    - javascript
  languageVersion: TypeScript 6.0 / ES2022+
  frameworks:
    - name: Svelte
      version: 5.x
  metaFrameworks: []
  scenarios:
    - 大型报表按批替换结果，本地只展示与筛选
sources:
  - key: svelte-state-raw
    basis: $state.raw 不为普通数据创建深层响应式代理，更新容器需重新赋值。
    boundary: 优化是否值得取决于数据与更新方式，raw 不会冻结对象。组件导出函数经 bind:this 调用的用法来源登记尚无对应条目，补登记前按本条说明的调用方式使用，不得误作模块导出。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 没有以目标报表规模测量代理或整体复制的成本。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 是否仍有代码依赖原地 push 或深层字段赋值自动刷新界面？
exceptions:
  allowed: true
  summary: 需要细粒度编辑时可继续使用普通 $state。
  conditions:
    - 行级输入频繁，整体复制成本超过代理开销。
  approvalAndVerification: 对照相同数据、同一操作序列的响应时间和实际显示值。
relatedRules:
  - FE-SVELTE-001
  - FE-PERF-002
  - FE-CMP-001
keywords:
  zh:
    - Svelte大表格
    - 原地修改不刷新
    - 深层代理
  en:
    - $state.raw
    - replace snapshot
    - Svelte deep reactivity
---

## 正文规定

经测量确认大批只读记录的代理开销明显时，可把整批快照放入 `$state.raw`。以新数组替换快照，选中、草稿等频繁编辑的数据单独管理。对外用只读类型明确快照边界，避免将原地修改当作刷新信号。

## 原因与典型错误后果

对普通数据的 raw 容器执行 `push`，底层数组可能已经改变，依赖它的计数却没有收到重新赋值通知。其他更新偶然引起界面变化会掩盖这个问题。

## 正例

```svelte
<script lang="ts">
  type Item = { readonly id: string };
  let rows = $state.raw<readonly Item[]>([]);
  const count = $derived(rows.length);

  export function replaceBatch(next: readonly Item[]) {
    rows = [...next];
  }
</script>

<p>共 {count} 行</p>
```

`export function replaceBatch` 是组件实例方法、不是模块导出：父级以 `bind:this` 取得实例后调用，如 `let board: BatchBoard; <BatchBoard bind:this={board} />` 后 `board.replaceBatch(next)`（实例变量要标注组件类型，严格 TS 下不要留无类型声明）。不需要父级命令式调用时，优先用回调/属性传新批次，避免引入未讲解的导出机制。

## 反例

```svelte
<script lang="ts">
  let rows = $state.raw<string[]>([]);
  const count = $derived(rows.length);
</script>

<button type="button" onclick={() => rows.push('A')}>增加一行</button>
<p>共 {count} 行</p>
```

## 例外与不适用条件

已存在的响应式对象放入 raw 数组仍可能独立触发更新。示例假定元素是不可变的普通记录，浅复制不会隔离可变的嵌套字段。需要频繁逐格编辑时优先按行设计更新路径。

## 检查方式与覆盖边界

分别传入 3 行、1 行和空数组，等待每次 DOM 更新后检查计数依次为 3、1、0。对反例单击一次，确认底层长度和显示数字不一致。再以生产数据规模对照解析、首次显示和替换耗时，决定是否保留优化。
