---
id: FE-REACT-006
titleZh: 为慢组件使用 memo 前核对重新渲染的原因
titleEn: Profile slow React children before introducing memo
summaryEn: Measure a representative interaction and compare render costs. Include function props in custom comparisons to avoid stale event closures.
level: 参考
chapter: '07'
domain: REACT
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
    - name: React
      version: 19.x
  metaFrameworks: []
  scenarios:
    - 订单大表格中频繁改变选中项，行渲染或自定义比较耗时
sources:
  - key: react-memo-comparator
    basis: memo 默认用 Object.is 逐项比较 props。自定义比较须考虑函数，否则子组件可能一直使用旧闭包。
    boundary: memo 是性能优化，不能依赖跳过渲染保证业务正确。
  - key: react-compiler
    basis: React Compiler 官方文档：编译器在构建期自动记忆化组件与 Hook 内的值，只优化 React 组件和 Hook、不跨组件共享记忆化；已稳定，但仍为可选接入，手动 memo 可保留作逃生口。
    boundary: 未接入编译器的工程不能宣称已获自动优化；接入后是否还需要手动 memo 看实际编译结果。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 没有固定设备或数据集可替代应用自身的渲染成本测量。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 比较函数放过权限、回调、币种或地区变化时，渲染和点击结果还正确吗？
exceptions:
  allowed: true
  summary: 简单行或每次输入都不同的组件可直接渲染。
  conditions:
    - 测量显示主要成本在请求、布局或比较本身。
  approvalAndVerification: 提交优化时附同设备、同数据的前后对照和旧回调反例。
relatedRules:
  - FE-REACT-001
  - FE-PERF-002
  - FE-CMP-001
keywords:
  zh:
    - React表格卡顿
    - 闭包过期
    - 自定义比较
    - 重复渲染
  en:
    - React memo
    - stale callback
    - custom comparator
    - render profiling
---

## 正文规定

先在接近生产的构建下记录一次筛选或切换选中行的耗时。若慢行经常收到相同输入，可缩小 props，将 `selectedId` 在父级转换为每行的 `selected`，传递已有的稳定处理函数，再评估 `memo`。

自定义比较返回 `true` 前要能证明输出和行为都等价，包含函数闭包。不应用深比较掩盖持续重建的对象。子组件自身的状态和所读 Context 变化仍能触发更新。

## 原因与典型错误后果

两个工作区都有编号 17。若比较函数只看编号，切换工作区后点击同一行，旧回调可能继续打开旧工作区的订单。只数渲染次数看不出这个错误，也没计算比较自身的成本。

## 正例

```tsx
import { memo, useCallback } from 'react';

type RowProps = { id: string; selected: boolean; open: (id: string) => void };
function Row({ id, selected, open }: RowProps) {
  return (
    // aria-current="false" 是合法显式值；本例偏好未选时不渲染该属性，属取舍而非语义纠错
    <button type="button" aria-current={selected ? 'true' : undefined} onClick={() => open(id)}>
      查看订单 {id}
    </button>
  );
}

const OrderRow = memo(Row);

// 父级传稳定回调，memo 才有意义：open 用 useCallback 固定（navigate 变化时才换），
// 不应在渲染中内联箭头函数逐行新建回调——本条为参考级，这是实测后的取舍而非硬禁
export function OrderList({
  rows,
  selectedId,
  navigate
}: {
  rows: readonly { id: string }[];
  selectedId: string;
  navigate: (id: string) => void;
}) {
  const open = useCallback((id: string) => navigate(id), [navigate]);
  return (
    <ul>
      {rows.map((row) => (
        <li key={row.id}>
          <OrderRow id={row.id} selected={row.id === selectedId} open={open} />
        </li>
      ))}
    </ul>
  );
}
```

## 反例

```tsx
const OrderRow = memo(Row, (a, b) => a.id === b.id && a.selected === b.selected);
```

## 例外与不适用条件

回调确实改变时，允许行重新渲染。若团队使用了 React Compiler 自动优化，先检查实际编译结果，再决定是否还需要手动 `memo`（React Compiler 已稳定但仍为可选接入，手动 `memo` 可保留作逃生口）。

## 检查方式与覆盖边界

保持编号和选中态不变，依次传入记录到两个独立数组的回调。切换后点击一次，只有第二个数组应收到编号。再比较有无缓存的耗时与交互延迟。此项需要目标工程和代表性设备。
