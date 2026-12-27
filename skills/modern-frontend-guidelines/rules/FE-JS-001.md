# FE-JS-001 · Prevent control flow statements inside finally blocks from overriding try/catch outcomes

**执行摘要** 防止 finally 中的控制流覆盖既有执行结果。

> v1.0.0 · 【强制】 · Avoid control flow statements whose abrupt completion escapes a finally block and overwrites try/catch return values or exceptions, understanding the exact boundary between ECMA-262 completion semantics, engineering prohibition, and ESLint 10.17.0 no-unsafe-finally.

**适用** 宿主 browser/node/worker/universal；阶段 authoring/build/ssr/client-runtime/test；语言 javascript/typescript (ES2022+)

**场景信号** 异常捕获与资源释放块；异步加载态收尾与清理逻辑

## 正文规定

1. `finally` 代码块仅用于执行收尾与资源清理（例如关闭句柄、清除计时器、记录收尾状态），**严禁在 `finally` 块中编写会导致非正常完成记录逃出 `finally` 的控制流语句**（包括直接 `return`、直接向外传播的 `throw`、以及跳出外层循环或外层标签的 `break` / `continue`）。
2. 函数的正常返回值必须在 `try`、`catch` 或 `try...finally` 语句之后统一返回；需要向上传播的异常不得被 `finally` 中的跳转或清理函数意外抛错静默覆盖。
3. 须清晰区分 **ECMAScript 运行期语义**、**团队工程禁令** 与 **ESLint 10.17.0 工具行为**：
   - `finally` 内定义的嵌套函数、箭头函数或类方法内部的 `return`，仅作用于该子函数自身，合法且 ESLint 放行；
   - `finally` 内部循环或 `switch` 中仅用于终止该内部结构的 `break` / `continue`（未指向外层标签），运行期在内部消费完毕不会改变 `finally` 的 `normal` 完成类型，ESLint 10.17.0 亦放行；
   - `finally` 内嵌 `try { throw ... } catch { ... }` 虽然在运行期被局部捕获、不会逃出 `finally`，但 ESLint 10.17.0 的 `no-unsafe-finally` 仍会保守报错，工程上亦应将此类复杂清理逻辑抽离到独立受保护函数，而非堆叠在 `finally` 块内；
   - `finally` 调用的外部清理函数若在运行期抛出未捕获异常，同样会覆盖 `try`/`catch` 原结果，而静态 lint 无法发现，须通过清理函数自身的异常防护与单元测试兜底。
4. 清理逻辑一律抽离为独立的无外泄异常函数再由 `finally` 调用，正例不得在 `finally` 内嵌 `try/catch` 示范容错（与第 3 点口径一致，避免被照抄）。异步清理返回的 Promise 须在异步边界等待并接住拒绝（同步 `try/finally` 接不住稍后发生的拒绝），或在契约中明示不等待及其后果；不得让清理拒绝成为未处理拒绝或覆盖原结果。

## 验证方法

静态检查 + 单元测试 + 人工评审（ESLint `no-unsafe-finally`） · 部分自动覆盖（需辅以测试/人工评审）

- 确认 finally 块仅执行幂等且有边界保护的清理操作（如释放句柄、标记状态收尾）
- 确认 finally 调用的清理辅助函数在运行期不会意外抛出未捕获异常覆盖 try/catch 的原始业务异常
- 理解 ESLint 10.17.0 对内嵌 try/catch 中 throw 的保守拦截行为，避免在 finally 内编写复杂嵌套异常流

**例外** 会导致非正常完成记录逃出 finally 块的 return、throw 及外层 break/continue 不设例外（allowed=false）；以下 conditions 不是豁免，而是本就不改变外层 finally 完成类型的合法局部控制流。

**关联规则** [FE-TS-001](./FE-TS-001.md)、[FE-ASYNC-001](./FE-ASYNC-001.md)、[FE-JS-007](./FE-JS-007.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-JS-001 原条款](../references/02-javascript-typescript.md#fe-js-001)，读到下一条规则前停止。
