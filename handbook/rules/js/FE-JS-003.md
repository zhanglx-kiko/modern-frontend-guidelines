---
id: FE-JS-003
titleZh: 明确闭包读取的时点和共享对象的修改权
titleEn: Define snapshot timing and mutation ownership
summaryEn: Capture submission values before deferral. Do not sort a borrowed array in place or mutate nested references shared with another view.
level: 强制
chapter: '04'
domain: JS
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - browser
    - node
    - worker
    - universal
  phases:
    - authoring
    - ssr
    - client-runtime
    - test
  languages:
    - javascript
    - typescript
  languageVersion: ES2022+
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 异步确认、延迟执行、排序和可变行数据
sources:
  - key: ecma-function-environment
    basis: 闭包通过词法环境解析外层绑定。
    boundary: 创建回调不会自动冻结它访问的对象。
  - key: ecma-in-place-sort
    basis: sort 会对原数组执行写入。
    boundary: 在副本上排序是保留输入顺序的一种方式。
  - key: lx-engineering-policy
    basis: 借用对象只读，修改权和读取时点需要明确。
    boundary: 不要求无差别深拷贝。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 本仓没有通用引用分析，需核对实际调用顺序和对象共享关系。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 给第二行更小的排序值，生成回调后把它的数量由 2 改为 5。第一个回调仍应返回该行和 2，原数组顺序保持不变。
exceptions:
  allowed: true
  summary: 需要实时读取的订阅可以保留引用。
  conditions:
    - 明确归本函数独占的工作数组允许就地排序，须确保没有共享的可变元素被连带修改。
  approvalAndVerification: 标明每层数据的所有者和预期读取时点。
relatedRules:
  - FE-CMP-001
  - FE-CMP-004
  - FE-ASYNC-001
keywords:
  zh:
    - 闭包
    - 作用域
    - 引用语义
    - 原地排序
    - 浅拷贝
    - 快照
  en:
    - closure
    - lexical scope
    - mutation
    - shallow copy
    - sort in place
---

## 正文规定

回调应明确读取操作发生时的值，还是执行时的最新值。确认框、批量请求等绑定某次操作时，提前提取所需字段。循环内为每个回调建立独立绑定，避免共享一个不断变化的下标。

未获修改权不得原地排序输入数组或改写其中的对象。复制外层数组只隔离顺序，修改嵌套字段还要沿变化路径创建新对象。

## 原因与典型错误后果

`const` 保证绑定不被重新赋值，无法固定对象内部的数量。确认时是两件，用户继续编辑为五件，晚执行的回调就可能送出从未确认的五件。

## 正例

```js
export function prepareLines(rows) {
  const sorted = [...rows].sort((a, b) => a.rank - b.rank);
  return sorted.map(({ id, detail: { quantity } }) => () => ({ id, quantity }));
}
```

## 反例

```js
export function prepareLines(rows) {
  rows.sort((a, b) => a.rank - b.rank);
  return rows.map((row) => () => ({ id: row.id, quantity: row.detail.quantity }));
}
```

## 例外与不适用条件

需要实时读取的订阅可以保留引用。明确归本函数独占的工作数组允许就地排序，须确保没有共享的可变元素被连带修改。

## 检查方式与覆盖边界

给第二行更小的排序值，生成回调后把它的数量由 2 改为 5。第一个回调仍应返回该行和 2，原数组顺序保持不变。

本仓没有通用引用分析，需核对实际调用顺序和对象共享关系。
