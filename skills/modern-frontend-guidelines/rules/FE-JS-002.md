# FE-JS-002 · Never swallow errors silently; rethrow, surface an observable error state, or report under control

**执行摘要** 禁止静默吞错，捕获的异常必须重抛、进入可观测错误态或受控上报。

> v1.0.0 · 【强制】 · Never hide failures behind an empty catch or a silent .catch fallback. Every locally caught exception is rethrown, turned into an observable error or degraded state, or written to controlled error reporting.

**适用** 宿主 browser/node/worker/universal；阶段 authoring/build/ssr/client-runtime/test；语言 javascript/typescript (ES2022+)

**场景信号** 异常捕获、拒绝处理与降级恢复

## 正文规定

1. **禁止静默吞错**：
   - 严禁编写空的 `catch {}`、`.catch(() => {})` 或无日志无反馈地 `.catch(() => null)` 掩盖异常；
   - 任何被局部捕获的异常必须满足三者之一：向上重新抛出（可包装上下文 `cause`）、进入明确可观测的界面错误/降级恢复态，或写入受控错误上报并附带说明为何可安全降级。

并发组合里丢弃 `rejected` 条目同样是吞错，选型与逐项处理见 `FE-JS-009`；严格相等与判空见 `FE-JS-008`。

## 验证方法

静态检查 + 单元测试 + 人工评审（ESLint `no-empty`、ESLint `no-restricted-syntax`、typescript-eslint `@typescript-eslint/only-throw-error`） · 部分自动覆盖（需辅以测试/人工评审）

- 核对所有 try/catch 与 .catch(...) 分支是否存在空回调或无痕吞错，确认异常要么向上传播、要么进入可观测的降级恢复路径

**例外** 非关键任务局部降级时仍须留痕，不得空 catch。

**关联规则** [FE-JS-001](./FE-JS-001.md)、[FE-JS-008](./FE-JS-008.md)、[FE-JS-009](./FE-JS-009.md)、[FE-TS-001](./FE-TS-001.md)、[FE-ASYNC-001](./FE-ASYNC-001.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-JS-002 原条款](../references/02-javascript-typescript.md#fe-js-002)，读到下一条规则前停止。
