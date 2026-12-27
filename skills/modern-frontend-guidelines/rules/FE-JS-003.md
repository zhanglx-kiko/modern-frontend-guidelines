# FE-JS-003 · Define snapshot timing and mutation ownership

**执行摘要** 明确闭包读取的时点和共享对象的修改权。

> v0.1.0 · 【强制】 · Capture submission values before deferral. Do not sort a borrowed array in place or mutate nested references shared with another view.

**适用** 宿主 browser/node/worker/universal；阶段 authoring/ssr/client-runtime/test；语言 javascript/typescript (ES2022+)

**场景信号** 异步确认、延迟执行、排序和可变行数据

## 正文规定

回调应明确读取操作发生时的值，还是执行时的最新值。确认框、批量请求等绑定某次操作时，提前提取所需字段。循环内为每个回调建立独立绑定，避免共享一个不断变化的下标。

未获修改权不得原地排序输入数组或改写其中的对象。复制外层数组只隔离顺序，修改嵌套字段还要沿变化路径创建新对象。

## 验证方法

人工评审 · 仅人工评审

- 给第二行更小的排序值，生成回调后把它的数量由 2 改为 5。第一个回调仍应返回该行和 2，原数组顺序保持不变。

**例外** 需要实时读取的订阅可以保留引用。

**关联规则** [FE-CMP-001](./FE-CMP-001.md)、[FE-CMP-004](./FE-CMP-004.md)、[FE-ASYNC-001](./FE-ASYNC-001.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-JS-003 原条款](../references/02-javascript-typescript.md#fe-js-003)，读到下一条规则前停止。
