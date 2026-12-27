# FE-REACT-006 · Profile slow React children before introducing memo

**执行摘要** 为慢组件使用 memo 前核对重新渲染的原因。

> v1.0.0 · 【参考】 · Measure a representative interaction and compare render costs. Include function props in custom comparisons to avoid stale event closures.

**适用** 宿主 browser/universal；阶段 authoring/client-runtime；语言 typescript/javascript (TypeScript 6.0 / ES2022+)；框架 React 19.x

**场景信号** 订单大表格中频繁改变选中项，行渲染或自定义比较耗时

## 正文规定

先在接近生产的构建下记录一次筛选或切换选中行的耗时。若慢行经常收到相同输入，可缩小 props，将 `selectedId` 在父级转换为每行的 `selected`，传递已有的稳定处理函数，再评估 `memo`。

自定义比较返回 `true` 前要能证明输出和行为都等价，包含函数闭包。不应用深比较掩盖持续重建的对象。子组件自身的状态和所读 Context 变化仍能触发更新。

## 验证方法

人工评审 · 仅人工评审

- 比较函数放过权限、回调、币种或地区变化时，渲染和点击结果还正确吗？

**例外** 简单行或每次输入都不同的组件可直接渲染。

**关联规则** [FE-REACT-001](./FE-REACT-001.md)、[FE-PERF-002](./FE-PERF-002.md)、[FE-CMP-001](./FE-CMP-001.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-REACT-006 原条款](../references/03-components-react.md#fe-react-006)，读到下一条规则前停止。
