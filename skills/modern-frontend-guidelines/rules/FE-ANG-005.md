# FE-ANG-005 · Switch Angular reads to the latest request and recover inside the inner stream

**执行摘要** Angular 查询流切换到最新请求，单次失败后仍可继续。

> v1.0.0 · 【推荐】 · Send empty input through switchMap to cancel pending reads. Handle per-request failures inside it and bind teardown to the complete subscription.

**适用** 宿主 browser/universal；阶段 authoring/client-runtime；语言 typescript (TypeScript 6.0 / ES2022+)；框架 Angular 22.x

**场景信号** 只显示最新匹配结果的库存搜索和可清空联想查询

## 正文规定

当只需要最新读取时，将每次输入都交给 `switchMap`，包括清空。若产品要求输入一变就撤销旧查询，可在新内部流中延迟发起请求。在该流中处理本次失败，将等待、空、失败和已加载状态作为数据传递。把销毁绑定放在切换操作之后，以便连同在途的内部订阅一起解除。

同一个冷请求流有多个订阅者时可能多次发出请求。组件可以只订阅一次，把结果保存在信号里供模板复用。

## 验证方法

人工评审 · 仅人工评审

- 输入清空能否立刻解除旧订阅？一次 HTTP 失败后同一输入框还能继续查吗？

**例外** 互相独立的任务不能互相取消。

**关联规则** [FE-ANG-002](./FE-ANG-002.md)、[FE-API-001](./FE-API-001.md)、[FE-ASYNC-001](./FE-ASYNC-001.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-ANG-005 原条款](../references/04-vue-angular-svelte.md#fe-ang-005)，读到下一条规则前停止。
