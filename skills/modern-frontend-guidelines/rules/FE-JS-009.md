# FE-JS-009 · Choose Promise concurrency combinators by business semantics and handle every rejection explicitly

**执行摘要** 按业务语义选择 Promise 并发组合并显式处理每项拒绝。

> v1.0.1 · 【强制】 · Handle concurrent Promise failures explicitly: Promise.all when every result is required, Promise.allSettled with every rejected entry inspected when partial success is acceptable. Never pass an async executor to new Promise.

**适用** 宿主 browser/node/worker/universal；阶段 authoring/build/ssr/client-runtime/test；语言 javascript/typescript (ES2022+)

**场景信号** 多异步请求并发聚合、部分容错与异常传播

## 正文规定

1. **按业务语义显式选择 `Promise` 并发组合并正确处理拒绝**：
   - 当多个独立异步任务**全部成功才构成有效结果**时，使用 `Promise.all`，并注意单项失败后 `Promise.all` 会立即拒绝，若其余在途请求不应继续消耗资源或产生副作用，应通过共享 `AbortController` 主动取消；
   - 当多个独立异步任务**允许部分成功、部分降级**时，使用 `Promise.allSettled`，并且**必须显式检查每一项的 `status === 'rejected'` 分支**（记录原因、上报指标或向界面输出可感知的局部降级信息）；
   - 启动与挂载拒绝处理须在同一 tick：别先启动一批 Promise、隔一段时间再攒起来等。正例那样同 tick 建好 tasks 数组并立刻交给组合器没问题。启动函数同步抛错须转为拒绝（如用 `async` 回调包裹），避免拒绝无人处理。
   - **禁止 `new Promise(async (resolve, reject) => { ... })`**：`async` executor 里抛的错没人接，外层这个 Promise 还可能永远不 settle。需要异步逻辑就直接写 `async` 函数返回它；真要用 executor，就写普通函数，并把内部 Promise 的拒绝接到 `reject` 上。

**按失败后还需要的结果选组合方式。** 订单和汇率缺一不可时可用 `Promise.all`，任一拒绝后不展示总价。独立的库存和评论可用 `allSettled` 分别显示成功与失败。把两笔写入放进 `all` 无法获得事务性，第一笔失败后第二笔仍可能完成。

## 验证方法

静态检查 + 单元测试 + 人工评审（ESLint `no-async-promise-executor`） · 部分自动覆盖（需辅以测试/人工评审）

- 核对并发任务选用 Promise.all（全部成功才采用结果，不能回滚）还是 Promise.allSettled（部分成功容错语义）是否与业务需求一致，且 Promise.all 失败时已评估是否需取消其余未完成请求
- 核对 Promise.allSettled 消费端是否遍历并处理了 status === "rejected" 的条目（上报、告警或界面降级提示），未只过滤 fulfilled 而静默丢弃错误

**例外** 非关键并发子任务局部降级时仍须处理拒绝。

**关联规则** [FE-JS-002](./FE-JS-002.md)、[FE-JS-008](./FE-JS-008.md)、[FE-ASYNC-001](./FE-ASYNC-001.md)、[FE-JS-004](./FE-JS-004.md)、[FE-TS-001](./FE-TS-001.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-JS-009 原条款](../references/02-javascript-typescript.md#fe-js-009)，读到下一条规则前停止。
