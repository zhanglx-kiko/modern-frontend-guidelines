# FE-JS-002 · Use strict equality by default and handle Promise concurrency and rejections without silent swallowing

**执行摘要** 默认使用严格相等并规范 Promise 并发与拒绝处理，禁止静默吞错。

> v1.0.0 · 【强制】 · Use strict equality by default. Ordinary nullish checks exclude document.all from their domain. ESLint smart exemptions do not guarantee coercion-free comparisons. Handle concurrent Promise failures explicitly.

**适用** 宿主 browser/node/worker/universal；阶段 authoring/build/ssr/client-runtime/test；语言 javascript/typescript (ES2022+)

**场景信号** 常规相等性比较与空值判定；多异步请求并发聚合、部分容错与异常传播

**必读正文** 原条款另有列表要求。执行或审核前必须提取[FE-JS-002 原条款](../references/02-javascript-typescript.md#fe-js-002)的「正文规定」，逐项核对。请在 Skill 根目录运行 `node scripts/lookup.mjs --spec FE-JS-002`。

## 执行要求摘录

本条含三部分：严格相等、Promise 并发组合、禁止静默吞错，评审须逐项核对。相等性靠 lint 查，Promise 选型和吞错靠评审与测试，命中一半别漏另一半。

**按失败后还需要的结果选组合方式。** 订单和汇率缺一不可时可用 `Promise.all`，任一拒绝后不展示总价。独立的库存和评论可用 `allSettled` 分别显示成功与失败。把两笔写入放进 `all` 无法获得事务性，第一笔失败后第二笔仍可能完成。

## 验证方法

静态检查 + 浏览器测试 + 单元测试 + 人工评审（ESLint `eqeqeq`、ESLint `no-empty`、ESLint `no-restricted-syntax`） · 部分自动覆盖（需辅以测试/人工评审）

- 检查判空输入是否可能包含 document.all，其余比较包括 typeof 均优先使用严格比较
- 核对并发任务选用 Promise.all（全部成功才采用结果，不能回滚）还是 Promise.allSettled（部分成功容错语义）是否与业务需求一致，且 Promise.all 失败时已评估是否需取消其余未完成请求
- 核对 Promise.allSettled 消费端是否遍历并处理了 status === "rejected" 的条目（上报、告警或界面降级提示），未只过滤 fulfilled 而静默丢弃错误

**例外** 仅对不含 HTMLAllCollection 的普通业务值允许使用 x == null 判空或 x != null 判非空。非关键并发子任务局部降级时仍须处理拒绝。

**关联规则** [FE-JS-001](./FE-JS-001.md)、[FE-TS-001](./FE-TS-001.md)、[FE-ASYNC-001](./FE-ASYNC-001.md)、[FE-JS-004](./FE-JS-004.md)

按手册自动生成。例外或证据只查同一条款，读到下一条规则前停止。
