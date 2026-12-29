---
id: FE-CMP-003
titleZh: 让列表状态跟随业务对象，拒绝按行号提交
titleEn: Bind row state and actions to a stable identity
summaryEn: Use stable keys and selected IDs. After reordering or filtering, derive the visible selection and verify the action target independently of its position.
level: 强制
chapter: '06'
domain: CMP
status: active
introducedIn: '1.0.0'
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
    - javascript
    - typescript
  languageVersion: ES2022+ / TypeScript 6.0
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 排序、筛选、虚拟列表和批量勾选操作
sources:
  - key: react-rendering-lists
    basis: React 用稳定的兄弟节点 key 匹配重排前后的条目。
    boundary: 组件 key 不会自动成为提交参数或 DOM id。
  - key: vue-for-state
    basis: Vue 列表渲染以 key 维持节点状态，模板 v-for 的键放在承载循环的 template 上。
    boundary: 只支撑 Vue 模板键要求；复合键编码与选中集合口径为本条工程约定。
  - key: lx-engineering-policy
    basis: 可移动行的选中、草稿和提交对象均以稳定身份关联。
    boundary: 选择仅限本页还是跨页保留由产品定义。
verification:
  methods:
    - static
    - manual
  coverage: partial
  coverageSummary: 'vue/require-v-for-key 查 Vue 模板 v-for 缺 key；选择器查 JSX map 直接返回无 key 元素与裸 Fragment（条件/逻辑表达式返回、先存变量再渲染查不到）；本地规则 lingxiao/no-index-key 以 warn 提醒 key 直接用 map 下标（复合键放行，固定静态列表靠评审确认）。key 用得对不对、选中项跟不跟业务对象仍靠评审与测试。'
  checkers:
    - tool: eslint-plugin-vue
      ruleKey: vue/require-v-for-key
      configRef: eslint.config.mjs
      optionsSummary: "'error'（覆盖 fixtures/lint/**/*.vue 与 examples/vue-nuxt/**/*.vue；只查 key 存在）"
      severity: error
      requireTypeInfo: false
      targetScopes:
        - vue-sfc
      targetPaths:
        - examples/vue-nuxt/app/app.vue
    - tool: ESLint
      ruleKey: no-restricted-syntax
      configRef: eslint.config.mjs
      optionsSummary: "'error' 选择器切片（JSX map 缺 key / 裸 Fragment；诊断消息带规则 ID，spread 放行）"
      severity: error
      requireTypeInfo: false
      targetScopes:
        - app-ts
        - unit-test-ts
        - node-js-scripts
        - react-tsx
      targetPaths:
        - examples/rule-explorer/src/controller.ts
        - tests/unit/contracts.test.ts
        - scripts/generate.mjs
        - examples/react-next/src/components/RuleChecklistClient.tsx
    - tool: ESLint
      ruleKey: lingxiao/no-index-key
      configRef: eslint.config.mjs
      optionsSummary: "'warn'（scripts/eslint-rules/ 本地规则；warn 不拦 CI，靠评审确认）"
      severity: warn
      requireTypeInfo: false
      targetScopes:
        - app-ts
        - unit-test-ts
        - node-js-scripts
        - react-tsx
      targetPaths:
        - examples/rule-explorer/src/controller.ts
        - tests/unit/contracts.test.ts
        - scripts/generate.mjs
        - examples/react-next/src/components/RuleChecklistClient.tsx
  fixtures:
    - fixtures/lint/compliant/fe-cmp-003-v-for-key.vue
    - fixtures/lint/violations/fe-cmp-003-v-for-key.vue
    - fixtures/lint/compliant/fe-cmp-003-map-key.tsx
    - fixtures/lint/violations/fe-cmp-003-map-key.tsx
    - fixtures/lint/compliant/fe-cmp-003-index-key.tsx
    - fixtures/lint/violations/fe-cmp-003-index-key.tsx
  tests:
    - scripts/verify-fixtures.mjs
  manualReviewPoints:
    - 在 A、B 中选 B 并填写草稿，倒序后检查草稿和选中仍属于 B。筛掉 B 后批量目标为空、选中集合默认保留，恢复筛选后自动复选；详情是否保留另见 FE-CMP-001。
exceptions:
  allowed: true
  summary: 完全固定的无状态展示项可以按位置渲染。
  conditions:
    - 一旦允许插入、重排、编辑或选择，重新评估键的稳定性和业务标识。
  approvalAndVerification: 用同名记录、重排及分页核验目标身份。
relatedRules:
  - FE-REACT-004
  - FE-CMP-001
  - FE-HTML-002
  - FE-API-002
  - FE-VUE-003
keywords:
  zh:
    - 列表稳定身份
    - 行号错位
    - 行索引错位
    - 批量选择
    - 分页勾选
    - 虚拟列表
    - 排序后错行
    - 跑到另一行
    - 编辑串行
    - 排序后错位
  en:
    - stable key
    - row identity
    - bulk selection
    - selection drift
    - virtual list
---

## 正文规定

能插入、重排或复用的行，必须用稳定且在对应集合内唯一的身份关联组件状态、草稿与操作对象。不得用当前下标、可变名称或每次渲染新生成的随机数承担这一职责。编号只在租户内唯一时，还要隔离租户；复合键须用结构化编码（如 `JSON.stringify([tenantId, id])`），不得用冒号等分隔符拼接——租户或编号含分隔符时拼接键会碰撞串户。

区分三种标识。渲染键用于匹配实例，业务标识用于读写，DOM 标识用于标签和说明关联。新增未保存行可在创建时分配本地键，收到服务器编号后明确如何保留编辑状态。

## 原因与典型错误后果

先选第二行，再按名称倒序。若只存下标，勾选可能跳到另一条记录。即使渲染键正确，按下标构造批量请求仍会处理错误对象。

## 正例

```js
// 选中集合用带租户作用域的复合键，跨租户同号不会串；此操作明确只处理可见选中行。
// 结构化编码避免拼接碰撞：`${'t:1'}:${'B'}` 与 `${'t'}:${'1:B'}` 拼接后相同，JSON 编码则不同
export function scopedKey(tenantId, id) {
  return JSON.stringify([tenantId, id]);
}
export function selectedVisibleIds(tenantId, rows, selectedKeys) {
  return rows.filter((row) => selectedKeys.has(scopedKey(tenantId, row.id))).map((row) => row.id);
}
const selected = new Set([scopedKey('t1', 'B')]);
selectedVisibleIds('t1', [{ id: 'B' }, { id: 'A' }], selected); // ['B']
```

渲染键与业务标识同源（框架写法见 `FE-REACT-004`）：

```tsx
// 合规：key 用带租户作用域的稳定业务标识，不用下标、不用裸 id（多租户同号混排会冲突）；
// 行内草稿状态随业务对象走。列表已按租户隔离时才可只用 row.id，须在代码处注明前提
rows.map((row) => <RowEditor key={scopedKey(row.tenantId, row.id)} row={row} />);
```

## 反例

```js
const checkedIndexes = new Set([1]); // 初始顺序 A、B
const sorted = [{ id: 'B' }, { id: 'A' }];
const targets = sorted.filter((_, i) => checkedIndexes.has(i)); // 误指向 A
```

## 例外与不适用条件

完全固定的无状态展示项可以按位置渲染。一旦允许插入、重排、编辑或选择，重新评估键的稳定性和业务标识。

## 检查方式与覆盖边界

在 A、B 中选 B 并填写草稿，倒序后检查草稿和选中仍属于 B。筛掉 B 后批量操作目标为空（只算可见行），但选中集合默认保留、恢复筛选后自动复选；详情展示可保留与否是另一回事，见 `FE-CMP-001`。产品若要求筛掉即清选择，须在筛选变化时显式清集合，不要靠目标计算顺带丢弃。

本例只演示可见选中项的计算与渲染键取法，不能据此推断框架实例、跨页选择和后端授权均已验证。静态检查覆盖三片：`vue/require-v-for-key` 查 Vue 模板 `v-for` 缺 `key`，选择器查 JSX `map` 直接返回无 `key` 元素与裸 Fragment，本地规则 `lingxiao/no-index-key` 以 `warn` 提醒 `key` 直接用 `map` 下标，正反例夹具在 `fixtures/lint/`，覆盖标 `partial`。条件/逻辑表达式返回、先存变量再渲染的缺 `key` 与复合键是否稳定查不到，仍靠评审与测试。
