# FE-GEN-003 · Separate repeatable decisions from commands

**执行摘要** 让判断可重复执行，把写入留给明确的操作入口。

> v1.0.0 · 【推荐】 · Keep eligibility checks repeatable. Trigger writes once at the action boundary and distinguish failed follow-up work from the original outcome.

**适用** 宿主 browser/node/worker/universal；阶段 authoring/ssr/client-runtime/test；语言 javascript/typescript (ES2022+ / TypeScript 6.0)

**场景信号** 预览和提交共用校验，提交成功后还需刷新列表

## 正文规定

按钮可用性、预览和最终提交若依赖同一条件，提取只读判断。时间、权限快照等会改变结果的输入由调用方明确提供。判断函数不应清草稿、发请求、消费额度或弹通知。

把写入放在意图明确的入口。若写入已有成功回执，后续列表刷新失败只重试读取，并把刷新失败的原因带出来上报或展示，别只留一个 stale 标志。写入自身超时按 `FE-API-002` 查证结果。

## 验证方法

人工评审 · 仅人工评审

- 连续运行预览与校验，库存应不变。让写入成功后刷新失败，再点恢复，写入仍应只有一次。

**例外** 同一操作可以在一个短函数内完成。

**关联规则** [FE-GEN-002](./FE-GEN-002.md)、[FE-CMP-001](./FE-CMP-001.md)、[FE-API-002](./FE-API-002.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-GEN-003 原条款](../references/01-foundations-html-css.md#fe-gen-003)，读到下一条规则前停止。
