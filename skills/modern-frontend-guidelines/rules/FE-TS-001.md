# FE-TS-001 · Explicitly handle Promise resolutions and rejections with type-aware linting

**执行摘要** 明确处理 Promise 的执行结果和拒绝。

> v1.0.0 · 【强制】 · Handle every Promise via await, return, or explicit error handling rather than leaving floating Promises or discarding them with void, enforced with @typescript-eslint/no-floating-promises (ignoreVoid: false).

**适用** 宿主 browser/node/worker/universal；阶段 authoring/build/ssr/client-runtime/test；语言 typescript (TypeScript 6.0 (strict))

**场景信号** 异步函数调用与事件回调中的 Promise 调度；后台刷新、状态更新与数据加载调用链

**必读正文** 原条款另有列表要求。执行或审核前必须提取[FE-TS-001 原条款](../references/02-javascript-typescript.md#fe-ts-001)的「正文规定」，逐项核对。请在 Skill 根目录运行 `node scripts/lookup.mjs --spec FE-TS-001`。

## 验证方法

静态检查 + 类型检查 + 人工评审（typescript-eslint `@typescript-eslint/no-floating-promises`、typescript-eslint `@typescript-eslint/no-misused-promises`、typescript-eslint `@typescript-eslint/await-thenable`） · 部分自动覆盖（需辅以测试/人工评审）

- 核对 .catch(() =&gt; {}) 是否为空吞错，确认拒绝分支具备明确状态回滚、用户反馈或受控日志记录
- 核对 DOM 事件监听器（非 async 签名）调用异步流程时，是否在边界统一 catch 并更新界面错误状态
- 确认所有需受检的 TypeScript 文件确实纳入对应 tsconfig 项目，而非落入无类型信息的回退解析

**例外** 仅当明确需要“即发即忘（fire-and-forget）”且已在 Promise 自身链尾挂载显式拒绝处理器时，才允许不 await；禁止通过裸 void 绕过拒绝处理。

**关联规则** [FE-JS-001](./FE-JS-001.md)、[FE-API-001](./FE-API-001.md)、[FE-ASYNC-001](./FE-ASYNC-001.md)、[FE-JS-002](./FE-JS-002.md)、[FE-JS-009](./FE-JS-009.md)

按手册自动生成。例外或证据只查同一条款，读到下一条规则前停止。
