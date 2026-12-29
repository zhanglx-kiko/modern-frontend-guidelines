---
id: FE-SVELTE-003
titleZh: Svelte 用带键 each 保留行实例，用 key 块限定重建区域
titleEn: Preserve Svelte rows with keyed each and scope resets with key blocks
summaryEn: Use a stable per-row key for moves and a key block only where a changed identity should destroy and recreate local state.
level: 推荐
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
    - 多附件重排和单个预览器切换，列表与预览状态寿命不同
sources:
  - key: svelte-each-key
    basis: 带键 each 根据每项唯一的键移动、添加或移除节点。
    boundary: 重排复用实例不能保证移除后再插入仍保留状态。
  - key: svelte-key-reset
    basis: key 块的表达式改变时销毁并重建块内内容。
    boundary: 需要重建的范围由组件的资源和状态决定。
verification:
  methods:
    - static
    - manual
  coverage: partial
  coverageSummary: 'svelte/require-each-key（examples/svelte-kit 子项目配置，recommended 内显式登记）查 each 缺键；键用得对不对、预览器重建与行内草稿保留仍靠评审与测试，样板只覆盖带键清单。'
  checkers:
    - tool: eslint-plugin-svelte
      ruleKey: svelte/require-each-key
      configRef: examples/svelte-kit/eslint.config.mjs
      optionsSummary: "'error'（examples/svelte-kit 子项目配置，recommended 内显式登记）"
      severity: error
      requireTypeInfo: false
      targetScopes:
        - svelte-sfc
      targetPaths:
        - examples/svelte-kit/src/routes/+page.svelte
  fixtures:
    - fixtures/lint/compliant/fe-svelte-003-each-key.svelte
    - fixtures/lint/violations/fe-svelte-003-each-key.svelte
  tests:
    - scripts/verify-fixtures.mjs
  manualReviewPoints:
    - 预览目标改变时，哪些组件应释放资源？哪些输入必须保留？
exceptions:
  allowed: true
  summary: 无状态固定占位行可省略业务键。
  conditions:
    - 没有记录身份或局部表单，位置本身即意义。
  approvalAndVerification: 用重排和切换两种操作分别检查挂载与销毁次数。
relatedRules:
  - FE-SVELTE-002
  - FE-PERF-003
  - FE-REACT-004
keywords:
  zh:
    - Svelte附件排序
    - 重建预览
    - 局部重置
  en:
    - keyed each
    - Svelte key block
    - remount preview
---

## 正文规定

对有局部编辑或焦点的集合，使用带键的 `{#each}`。刷新会创建新对象时，优先选跨刷新稳定的字符串或数字。确实需要初始化新实例的单个区域，可用 `{#key}` 限定重建范围。

切换附件预览不应清空整张单据。若预览器本身允许编辑，先按离开策略保存或确认，再更新选中标识。

## 原因与典型错误后果

无键循环会按位置更新，删除第一项后可能把它的局部备注留给第二项。反过来，若用当前预览编号包住整个列表，每次切换都会销毁全部行实例。

## 正例

附件备注属于行实例。预览器只在换附件时重建，并在销毁时释放由它创建的对象 URL。

```svelte
{#each files as file (file.id)}
  <AttachmentNote {file} />
{/each}

{#if selected}
  {#key selected.id}
    <Preview file={selected} />
  {/key}
{/if}
```

## 反例

```svelte
{#key selected?.id}
  {#each files as file}
    <AttachmentNote {file} />
  {/each}
{/key}
```

## 例外与不适用条件

没有局部状态的重复占位元素可以使用无键循环。预览器能根据新属性正确更新并清理旧资源时，可直接复用实例。

## 检查方式与覆盖边界

编辑 A 的备注，重排后替换为相同 ID 的新对象，再从 A 切换预览到 B。核对备注仍属 A，行未重新挂载，旧预览器释放一次。若只改附件名称，预览器不应重新创建。需在实际组件中记录实例与资源。`svelte/require-each-key`（子项目配置）静态查 `each` 缺键，正反例夹具在 `fixtures/lint/`。
