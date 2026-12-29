---
id: FE-JS-001
titleZh: 防止 finally 中的控制流覆盖既有执行结果
titleEn: Prevent control flow statements inside finally blocks from overriding try/catch outcomes
summaryEn: Avoid control flow statements whose abrupt completion escapes a finally block and overwrites try/catch return values or exceptions, understanding the exact boundary between ECMA-262 completion semantics, engineering prohibition, and ESLint 10.17.0 no-unsafe-finally.
level: 强制
chapter: '04'
domain: JS
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - browser
    - node
    - worker
    - universal
  phases:
    - authoring
    - build
    - ssr
    - client-runtime
    - test
  languages:
    - javascript
    - typescript
  languageVersion: ES2022+
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 异常捕获与资源释放块
    - 异步加载态收尾与清理逻辑
sources:
  - key: ecma-262-standard
    basis: 'ECMA-262（第 17 版，ECMAScript 2026）14.15.3 规定：执行完 try/catch 产生完成记录 B 后执行 finally 产生 F；仅当 F 的完成类型不是 normal（即 return/throw/break/continue 最终逃出 finally 块）时，F 才会覆盖 B。'
    boundary: 'finally 中使用控制流语句在 ECMAScript 中属于合法语法而非语法错误；在 finally 内部循环中消费的 break/continue 或内部 try/catch 局部捕获的 throw 不会导致 finally 以非正常完成结束。禁止不安全的 finally 控制流属于工程正确性规约。'
  - key: eslint-no-unsafe-finally
    basis: '经核对本仓锁定的 ESLint 10.17.0 源码（lib/rules/no-unsafe-finally.js）与官方文档：该规则拦截直接离开 finally 块的 return、throw、外层 break/continue，放行嵌套函数/类内的 return 及嵌套循环/switch 内的局部 break/continue，但对 finally 内嵌 try/catch 局部捕获的 throw 仍会保守报错。'
    boundary: 'ESLint no-unsafe-finally 属于静态 AST 检查，存在两类与运行期语义的差异：（1）对 finally 内部 try/catch 局部捕获的 throw 会保守报错；（2）无法静态阻止 finally 调用的清理辅助函数在运行期意外抛出新异常覆盖原结果。因此自动化覆盖定级为 partial，不夸大为完整覆盖。'
verification:
  methods:
    - static
    - unit
    - manual
  coverage: partial
  coverageSummary: 'ESLint 10.17.0 的 no-unsafe-finally 自动拦截 finally 中直接 return/throw 与逃出 finally 的 break/continue（同时会保守拦截内嵌 try/catch 中的 throw），但无法静态拦截清理函数在运行期抛出的异常；须结合行为单测与人工评审确保清理逻辑自身安全。'
  checkers:
    - tool: ESLint
      ruleKey: no-unsafe-finally
      configRef: eslint.config.mjs
      optionsSummary: "'error'（覆盖 JS/MJS 与 TS 源码及夹具）"
      severity: error
      requireTypeInfo: false
      targetScopes:
        - node-js-scripts
        - app-ts
        - unit-test-ts
      targetPaths:
        - scripts/generate.mjs
        - eslint.config.mjs
        - examples/rule-explorer/src/controller.ts
        - tests/unit/contracts.test.ts
  fixtures:
    - fixtures/lint/compliant/fe-js-001-safe-finally.js
    - fixtures/lint/violations/fe-js-001-unsafe-finally.js
  tests:
    - scripts/verify-fixtures.mjs
    - tests/unit/rule-behaviors.test.ts
  manualReviewPoints:
    - 确认 finally 块仅执行幂等且有边界保护的清理操作（如释放句柄、标记状态收尾）
    - 确认 finally 调用的清理辅助函数在运行期不会意外抛出未捕获异常覆盖 try/catch 的原始业务异常
    - 理解 ESLint 10.17.0 对内嵌 try/catch 中 throw 的保守拦截行为，避免在 finally 内编写复杂嵌套异常流
exceptions:
  allowed: false
  summary: '会导致非正常完成记录逃出 finally 块的 return、throw 及外层 break/continue 不设例外（allowed=false）；以下 conditions 不是豁免，而是本就不改变外层 finally 完成类型的合法局部控制流。'
  conditions:
    - '非豁免情形：在 finally 块内定义独立回调或内部函数时，该函数体自身的 return 不影响外层 finally 的完成记录，属于合法用法且 ESLint 放行'
    - '非豁免情形：在 finally 块内部编写局部循环或 switch 时，仅作用于该内部循环/switch 的无标签 break/continue（或指向 finally 内部标签的跳转）在运行期不会逃出 finally，且 ESLint 10.17.0 放行'
  approvalAndVerification: '逃出 finally 的控制流跳转不允许豁免；清理逻辑须保持简洁无外泄异常，并通过 ESLint 与单元测试验证原始返回值及异常完整传播。'
relatedRules:
  - FE-TS-001
  - FE-ASYNC-001
  - FE-JS-007
keywords:
  zh:
    - finally控制流
    - 吞掉异常
    - 覆盖返回值
    - no-unsafe-finally
    - 完成记录
    - 错误传播
  en:
    - unsafe finally
    - control flow
    - swallowed exception
    - no-unsafe-finally
    - completion record
    - try finally
---

## 正文规定

1. `finally` 代码块仅用于执行收尾与资源清理（例如关闭句柄、清除计时器、记录收尾状态），**严禁在 `finally` 块中编写会导致非正常完成记录逃出 `finally` 的控制流语句**（包括直接 `return`、直接向外传播的 `throw`、以及跳出外层循环或外层标签的 `break` / `continue`）。
2. 返回值在 `try`/`catch` 里算好、到 `try...finally` 之后再统一 `return`。`finally` 仍会在 `try` 或 `catch` 中的 `return` 生效前执行，因此直接 `return` 不会跳过收尾；统一出口是为了让分支更清楚，并避免 `finally` 中的控制流或清理函数抛错覆盖返回值或向上传播的异常。
3. 须清晰区分 **ECMAScript 运行期语义**、**团队工程禁令** 与 **ESLint 10.17.0 工具行为**：
   - `finally` 内定义的嵌套函数、箭头函数或类方法内部的 `return`，仅作用于该子函数自身，合法且 ESLint 放行；
   - `finally` 内部循环或 `switch` 中仅用于终止该内部结构的 `break` / `continue`（未指向外层标签），运行期在内部消费完毕不会改变 `finally` 的 `normal` 完成类型，ESLint 10.17.0 亦放行；
   - `finally` 内嵌 `try { throw ... } catch { ... }` 虽然在运行期被局部捕获、不会逃出 `finally`，但 ESLint 10.17.0 的 `no-unsafe-finally` 仍会保守报错，工程上亦应将此类复杂清理逻辑抽离到独立受保护函数，而非堆叠在 `finally` 块内；
   - `finally` 调用的外部清理函数若在运行期抛出未捕获异常，同样会覆盖 `try`/`catch` 原结果，而静态 lint 无法发现，须通过清理函数自身的异常防护与单元测试兜底。
4. 可能抛错的清理逻辑先抽成独立函数，在函数内部把异常接住、不往外抛，再由 `finally` 调用它，正例不得在 `finally` 内嵌 `try/catch` 示范容错（与第 3 点口径一致，避免被照抄）；`loading = false` 这类简单赋值直接写在 `finally` 里就行，不用为它单抽函数。清理错误要进受控上报（见 `FE-JS-002`），正例里的 `console.warn` 只是占位。异步清理返回的 Promise 须在异步边界等待并接住拒绝（同步 `try/finally` 接不住稍后发生的拒绝），或在契约中明示不等待及其后果；不得让清理拒绝成为未处理拒绝或覆盖原结果。

## 原因与典型错误后果

根据 ECMA-262 第 17 版（`14.15.3 Runtime Semantics: Evaluation`），引擎求值 `try ... finally` 时，会先保存 `try`（或 `catch`）产生的完成记录 `B`，再求值 `finally` 产生完成记录 `F`。**只有当 `F.[[Type]]` 不是 `normal` 时（即非正常完成记录最终逃出了 `finally` 块），引擎才会丢弃 `B` 并改用 `F`**；若 `F.[[Type]]` 为 `normal`，引擎会恢复原始的 `B`。

**在 `finally` 中写 `return` / `throw` 并非 ECMAScript 语法错误**，代码可正常解析和执行，因此缺陷极具隐蔽性：

- `try` 中抛出的真实业务错误或网络异常被 `finally` 的 `return` 完全吞没，调用方误以为操作成功；
- `try` 中计算出的有效返回值被 `finally` 的默认值或 `throw` 覆盖，导致静默返回错误数据或掩盖根因；
- `finally` 中指向外层循环或标签的 `break` / `continue` 绕过原本挂起的异常抛出；
- `finally` 调用的清理函数在运行期意外抛错，同样会以 `throw` 完成记录逃出 `finally` 覆盖 `try` 原异常。

## 正例

```js
// 独立受保护的清理函数：内部容错、无外泄异常。onCleanup 可以是同步的，
// 也可以返回 Promise，拒绝在这里接住。要等清理真正做完，调用方须在
// async 边界 await 本函数；同步边界只能保证它不覆盖原结果，等不到它完成。
async function notifyCleanupSafely(onCleanup, result) {
  try {
    await onCleanup(`cleaned:${result}`);
  } catch {
    console.warn('规则清理记录失败'); // 占位：项目里换成受控上报，保留原始结果或异常
  }
}

export function parseRuleTag(rawInput, onCleanup) {
  let result = 'UNKNOWN';
  try {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      throw new Error('Rule tag must not be empty');
    }
    result = trimmed.toUpperCase();
  } finally {
    // 清理抽离为独立受保护函数：finally 内不嵌 try/catch、不写控制流。
    // 这里是同步边界，明示不等清理完成（它可能在返回后才结束），
    // 但拒绝已被函数内部接住，不会变成未处理拒绝。
    void notifyCleanupSafely(onCleanup, result);
  }
  return result;
}
```

## 反例

```js
export function parseRuleTagUnsafe(rawInput) {
  try {
    if (!rawInput.trim()) {
      throw new Error('Rule tag must not be empty');
    }
    return rawInput.trim().toUpperCase();
  } finally {
    // 违规一：直接 return 会产生逃出 finally 的 abrupt completion，吞掉 try 的 Error 并覆盖返回值
    return 'FALLBACK';
  }
}

export function maskOriginalOutcomeWithThrow(rawInput) {
  try {
    return rawInput.trim().toUpperCase();
  } finally {
    // 违规二：直接向外传播的 throw 覆盖 try 原本正常的返回值或原始异常
    throw new Error('Cleanup failure masked original outcome');
  }
}
```

## 例外与不适用条件

- 会导致非正常完成记录逃出 `finally` 的 `return`、`throw` 与外层 `break` / `continue` **不设业务例外**。
- `finally` 内声明的箭头函数、普通函数或类方法内部的 `return`，以及 `finally` 内部循环/`switch` 内的局部 `break`/`continue` 属于内部局部控制流，不会改变外层 `finally` 完成类型，不属于本条禁止对象。
- 若清理逻辑确需内部容错，应封装为独立的无外泄异常辅助函数（在辅助函数体内完成 `try/catch`），避免在 `finally` 块中直接嵌套 `throw` 触发 ESLint 保守告警并降低可读性。

## 检查方式与覆盖边界

把观察器替换成一个直接抛错的函数，再换成返回拒绝 Promise 的函数。有效标签仍应返回大写，空标签仍应抛出原始校验错误，拒绝不成为未处理拒绝。要断言清理已完成，须在异步边界 await 清理函数，同步 `try` 等不到稍后发生的拒绝。

- **静态检查（`static`）**：`eslint.config.mjs` 在 ESLint 10.17.0 中对 JS/MJS/TS 生产源码与夹具均启用 `no-unsafe-finally: 'error'`，由 `scripts/verify-fixtures.mjs` 核验默认生产路径探针与成对正反例夹具。
- **行为与工具边界单元测试（`unit`）**：`tests/unit/rule-behaviors.test.ts` 在运行期实测证明 `finally` 直接 `return`/`throw` 与清理函数运行期抛错会覆盖原结果，并实测验证 ESLint 10.17.0 对内部循环 `break`（放行）、嵌套函数 `return`（放行）与内嵌 `try/catch` 局部 `throw`（保守报错）的真实行为差异。
- **覆盖边界与人工评审（`manual`）**：由于静态 AST 规则无法阻止被调用的清理函数在运行期抛错，且对局部捕获的 `throw` 采取保守策略，本条覆盖程度准确标为 `partial`，清理函数的运行期异常防护仍需单元测试与人工评审兜底。
