# FE-JS-001 · Prevent control flow statements inside finally blocks from overriding try/catch outcomes

**执行摘要** 防止 finally 中的控制流覆盖既有执行结果。

> v1.0.0 · 【强制】 · Avoid control flow statements whose abrupt completion escapes a finally block and overwrites try/catch return values or exceptions, understanding the exact boundary between ECMA-262 completion semantics, engineering prohibition, and ESLint 10.17.0 no-unsafe-finally.

**适用** 宿主 browser/node/worker/universal；阶段 authoring/build/ssr/client-runtime/test；语言 javascript/typescript (ES2022+)

**场景信号** 异常捕获与资源释放块；异步加载态收尾与清理逻辑

**必读正文** 原条款另有列表要求。执行或审核前必须提取[FE-JS-001 原条款](../references/02-javascript-typescript.md#fe-js-001)的「正文规定」，逐项核对。请在 Skill 根目录运行 `node scripts/lookup.mjs --spec FE-JS-001`。

## 验证方法

静态检查 + 单元测试 + 人工评审（ESLint `no-unsafe-finally`） · 部分自动覆盖（需辅以测试/人工评审）

- 确认 finally 块仅执行幂等且有边界保护的清理操作（如释放句柄、标记状态收尾）
- 确认 finally 调用的清理辅助函数在运行期不会意外抛出未捕获异常覆盖 try/catch 的原始业务异常
- 理解 ESLint 10.17.0 对内嵌 try/catch 中 throw 的保守拦截行为，避免在 finally 内编写复杂嵌套异常流

**例外** 会导致非正常完成记录逃出 finally 块的 return、throw 及外层 break/continue 不设例外（allowed=false）；以下 conditions 不是豁免，而是本就不改变外层 finally 完成类型的合法局部控制流。

**关联规则** [FE-TS-001](./FE-TS-001.md)、[FE-ASYNC-001](./FE-ASYNC-001.md)、[FE-JS-007](./FE-JS-007.md)

按手册自动生成。例外或证据只查同一条款，读到下一条规则前停止。
