# FE-JS-007 · Give module resources an explicit owner

**执行摘要** 由使用方启动和释放模块资源。

> v1.0.1 · 【推荐】 · Keep reusable module imports safe in every supported host. Allocate per-instance subscriptions on demand and provide a matching disposer.

**适用** 宿主 browser/node/universal；阶段 authoring/ssr/client-runtime/test；语言 javascript/typescript (ES2022+)

**场景信号** 共用 ES 模块、页面订阅、测试与服务端导入

## 正文规定

共享模块尽量只在顶层声明类型、常量和函数。依赖 DOM、会话或页面实例的资源，由使用方在该环境就绪时启动，并保存对应释放函数。一次初始化涉及多项资源时，后一步失败也要释放已取得的部分。

检查静态导入整条依赖链。只在调用函数前判断浏览器环境，挡不住被导入模块在求值时访问 `window`。

## 验证方法

人工评审 · 仅人工评审

- 无 window 的环境导入正例不应失败。启动两次，释放一份，再触发 resize，仅剩另一份响应。全部释放后不再响应。

**例外** 应用入口可以承担明确的全局初始化。

**关联规则** [FE-PERF-003](./FE-PERF-003.md)、[FE-SSR-001](./FE-SSR-001.md)、[FE-SSR-008](./FE-SSR-008.md)、[FE-GEN-003](./FE-GEN-003.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-JS-007 原条款](../references/02-javascript-typescript.md#fe-js-007)，读到下一条规则前停止。
