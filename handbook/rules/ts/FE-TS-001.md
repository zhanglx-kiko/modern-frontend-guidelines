---
id: FE-TS-001
titleZh: 明确处理 Promise 的执行结果和拒绝
titleEn: Explicitly handle Promise resolutions and rejections with type-aware linting
summaryEn: 'Handle every Promise via await, return, or explicit error handling rather than leaving floating Promises or discarding them with void, enforced with @typescript-eslint/no-floating-promises (ignoreVoid: false).'
level: 强制
chapter: '05'
domain: TS
status: active
introducedIn: '0.1.0'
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
    - typescript
  languageVersion: TypeScript 6.0 (strict)
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 异步函数调用与事件回调中的 Promise 调度
    - 后台刷新、状态更新与数据加载调用链
sources:
  - key: ts-eslint-no-floating-promises
    basis: 'typescript-eslint 8.76.0 的类型感知规则 @typescript-eslint/no-floating-promises 可识别未 await、未 return 且未附带拒绝处理的 Promise 表达式；本手册显式配置 ignoreVoid: false。'
    boundary: '工具默认配置将 ignoreVoid 设为 true，本手册基于工程可靠性主动收紧为 false；该规则仅保证语法与类型层面对 Promise 进行了挂载处理，不能证明业务异常恢复逻辑正确或完整。'
  - key: ecma-promise-combinators
    basis: 'Promise.prototype.then 注册的两个处理器分别接收上游的兑现与拒绝，处理器抛错使下游 Promise 拒绝；Promise.all / Promise.allSettled 把多个 Promise 组合为一个待处理结果。'
    boundary: 这是链式处理的运行语义，类型感知规则只能覆盖部分调用形态。
  - key: lx-engineering-policy
    basis: '单纯使用 void promise() 可能让部分 lint 配置放行，不会阻止运行期触发 unhandledrejection，因此本手册在 TypeScript 工程中禁止用裸 void 丢弃 Promise。'
    boundary: '适用于开启类型感知检查的 TypeScript 源码；纯 JavaScript 文件无法获得同等类型推导覆盖。'
verification:
  methods:
    - static
    - type
    - manual
  coverage: partial
  coverageSummary: 'typescript-eslint 8.76.0 类型感知三键：no-floating-promises（ignoreVoid/ignoreIIFE 均为 false）查悬空 Promise，no-misused-promises（默认配置）查把 Promise 交给 void 上下文（async 监听器、async forEach 等），await-thenable 查 await 非 thenable；三键覆盖 app 与 tests 的 TS 块及夹具，react-tsx 与 vue-sfc 块无类型信息不在射程。then/catch 处理器自身抛错的下游拒绝、业务异常是否合理恢复仍靠测试与评审。'
  checkers:
    - tool: typescript-eslint
      ruleKey: '@typescript-eslint/no-floating-promises'
      configRef: eslint.config.mjs
      optionsSummary: "['error', { ignoreVoid: false, ignoreIIFE: false }]（绑定 tsconfig.app.json / tsconfig.node.json / tsconfig.fixtures.json）"
      severity: error
      requireTypeInfo: true
      requiredOptions:
        ignoreVoid: false
        ignoreIIFE: false
      targetScopes:
        - app-ts
        - unit-test-ts
      targetPaths:
        - examples/rule-explorer/src/main.ts
        - examples/rule-explorer/src/controller.ts
        - tests/unit/async-controller.test.ts
    - tool: typescript-eslint
      ruleKey: '@typescript-eslint/no-misused-promises'
      configRef: eslint.config.mjs
      optionsSummary: "'error' 默认配置（checksVoidReturn/checksConditionals 等全开；绑定 tsconfig.app/node/fixtures）"
      severity: error
      requireTypeInfo: true
      targetScopes:
        - app-ts
        - unit-test-ts
      targetPaths:
        - examples/rule-explorer/src/controller.ts
        - tests/unit/contracts.test.ts
    - tool: typescript-eslint
      ruleKey: '@typescript-eslint/await-thenable'
      configRef: eslint.config.mjs
      optionsSummary: "'error'（绑定 tsconfig.app/node/fixtures）"
      severity: error
      requireTypeInfo: true
      targetScopes:
        - app-ts
        - unit-test-ts
      targetPaths:
        - examples/rule-explorer/src/controller.ts
        - tests/unit/contracts.test.ts
  fixtures:
    - fixtures/lint/compliant/fe-ts-001-handled-promises.ts
    - fixtures/lint/violations/fe-ts-001-floating-promises.ts
    - fixtures/lint/compliant/fe-ts-001-misused-promises.ts
    - fixtures/lint/violations/fe-ts-001-misused-promises.ts
    - fixtures/lint/compliant/fe-ts-001-await-thenable.ts
    - fixtures/lint/violations/fe-ts-001-await-thenable.ts
  tests:
    - scripts/verify-fixtures.mjs
    - tests/unit/handbook-validation.test.ts
  manualReviewPoints:
    - 核对 .catch(() => {}) 是否为空吞错，确认拒绝分支具备明确状态回滚、用户反馈或受控日志记录
    - 核对 DOM 事件监听器（非 async 签名）调用异步流程时，是否在边界统一 catch 并更新界面错误状态
    - 确认所有需受检的 TypeScript 文件确实纳入对应 tsconfig 项目，而非落入无类型信息的回退解析
    - 核查 lint 放行形态：.then(a, b) / .catch(h) 的处理器自身抛错、async DOM 事件监听器、React/Vue 样板中的悬空 Promise，确认下游拒绝有人接
exceptions:
  allowed: true
  summary: '仅当明确需要“即发即忘（fire-and-forget）”且已在 Promise 自身链尾挂载显式拒绝处理器时，才允许不 await；禁止通过裸 void 绕过拒绝处理。'
  conditions:
    - 'DOM 事件监听回调无法返回 Promise 给浏览器事件系统时，须在边界通过显式 .catch(handleError) 或内部 async try/catch 处理拒绝'
    - '遥测上报等非阻塞后台调用，须封装为内部已消化异常并返回 void 的安全函数，或在调用点显式链式调用 .catch(reportFailure)'
  approvalAndVerification: '事件边界和后台触发路径需通过单元或浏览器测试确认拒绝不会触发全局 unhandledrejection 事件。'
relatedRules:
  - FE-JS-001
  - FE-API-001
  - FE-ASYNC-001
  - FE-JS-002
  - FE-JS-009
keywords:
  zh:
    - 悬空Promise
    - 未处理拒绝
    - ignoreVoid
    - 异步错误处理
    - 类型感知检查
  en:
    - floating promises
    - unhandled rejection
    - no-floating-promises
    - ignoreVoid
    - typescript-eslint
---

## 正文规定

1. 在 TypeScript 代码中调用返回 `Promise` 的函数或表达式时，**必须明确处理其执行结果与拒绝路径**，包括以下合法方式之一：
   - 在 `async` 函数中使用 `await` 等待并在适当边界捕获异常；
   - 将该 `Promise` `return` 给上层调用者，由上层负责统一处理；
   - 在同步回调边界（如 DOM 事件监听器）显式挂载 `.catch(onRejected)` 处理拒绝。`.then(onFulfilled, onRejected)` 的第二个参数只处理上游拒绝，不能接住同一次调用中 `onFulfilled` 抛出的错误。还需处理返回的新 Promise；
   - 链式形态 `.then(onFulfilled).catch(onRejected)`，由链尾的 `.catch` 接住上游与 `onFulfilled` 两处拒绝（`onRejected` 自身抛错产生的下游拒绝仍须再处理）；
   - 先用 `Promise.all([...])` / `Promise.allSettled([...])` 组合，再对组合结果按上面任一方式处理。
2. **禁止裸调用返回 `Promise` 的函数而不处理其结果**，也**禁止仅使用 `void someAsyncTask()` 丢弃 Promise**。
3. 本仓受检 TypeScript 项目的 ESLint 配置必须接入真实的 TypeScript 类型信息，并将 `@typescript-eslint/no-floating-promises` 的 `ignoreVoid` 与 `ignoreIIFE` 选项均显式设为 `false`（异步 IIFE 同样须处理拒绝，不得靠 IIFE 形态绕过）。

## 原因与典型错误后果

当一个 `Promise` 既没有 `await`、没有 `return`，也没有挂载拒绝处理器时，若其异步操作失败，可能成为宿主报告的未处理拒绝。

许多团队习惯沿用 `typescript-eslint` 默认的 `ignoreVoid: true`，用 `void loadRuleDetail(id)` 消除告警。然而 `void` 运算符只是在语法层面求值并丢弃表达式结果，**完全不会附加任何拒绝处理逻辑**。一旦请求失败或解析报错，该拒绝仍然会逃逸为未处理异常，且界面可能永远卡在加载态或保持陈旧错误状态。

## 正例

```ts
export async function refreshRuleAndReturn(
  loadDetail: (id: string) => Promise<string>,
  id: string
): Promise<string> {
  // 合法方式一：await 并传播给上层边界
  const detail = await loadDetail(id);
  return detail;
}

export function triggerRuleLoadInEvent(
  loadDetail: (id: string) => Promise<void>,
  id: string,
  onError: (reason: unknown) => void
): void {
  // async 封装统一接住 loadDetail 同步抛错与异步拒绝；
  // onError 抛错也须在此接住，不得产生新的未处理拒绝。
  const run = async (): Promise<void> => {
    try {
      await loadDetail(id);
    } catch (error) {
      try {
        onError(error);
      } catch {
        // 错误处理器自身失败：记录到受控诊断通道，不得再抛
      }
    }
  };
  run().catch(() => {
    // run 内部已消化全部失败，此处仅作最后防线，避免未处理拒绝；
    // 不得把这个空 catch 形态复制到未全消化的链尾，那样只是吞错
  });
}

export function forwardRuleLoad(
  loadDetail: (id: string) => Promise<string>,
  id: string
): Promise<string> {
  // 合法方式三：直接返回给调用方处理
  return loadDetail(id);
}
```

## 反例

```ts
export function badFloatingCalls(loadDetail: (id: string) => Promise<string>, id: string): void {
  // 违规一：悬空 Promise，既未 await/return 也未挂载错误处理
  loadDetail(id);

  // 违规二：仅使用 void 丢弃，无法捕获运行期拒绝（ignoreVoid: false 将拦截此写法）
  void loadDetail(id);
}
```

## 例外与不适用条件

- 本条不禁止“不阻塞当前同步回调的异步启动”，但要求必须在启动点或封装函数内部显式消化拒绝（例如 `task().catch(handleError)`），而不是裸调或裸 `void`。
- 未接入类型服务的 JavaScript 文件无法运行 `@typescript-eslint/no-floating-promises`，需结合运行期 `unhandledrejection` 监控与代码评审把关。

## 检查方式与覆盖边界

分别让请求拒绝、成功回调抛错、错误上报失败。检查哪些错误进入恢复界面，哪一段还会产生新的拒绝。仅通过 `ignoreVoid: false` 不能证明整条链安全。

- **类型感知静态检查（`static` + `type`）**：`eslint.config.mjs` 分别为应用源码（`tsconfig.app.json`）、测试与配置（`tsconfig.node.json`）及校验夹具（`tsconfig.fixtures.json`）提供真实 TS 类型信息，启用 `@typescript-eslint/no-floating-promises: ['error', { ignoreVoid: false, ignoreIIFE: false }]`，并同开 `no-misused-promises`（默认配置，查把 Promise 交给 void 上下文）与 `await-thenable`（查 await 非 thenable）。`scripts/verify-fixtures.mjs` 通过 `calculateConfigForFile` 与诊断校验双重确认规则真实生效。
- **覆盖边界（`manual`）**：checker 覆盖小于本条条款，以下两类 lint 放行、须人工核查：① `.then(a, b)` / `.catch(h)` 即被视为已处理，处理器自身抛错产生的下游拒绝 lint 不拦；② react-tsx 与 vue-sfc 两个 ESLint 块无类型信息 project、三键均未启用，React/Vue 样板里的悬空 Promise 不被本条 checker 覆盖。此外静态检查无法判断 `.catch(...)` 内部是否真正向用户反馈错误或恢复状态（例如空回调 `.catch(() => {})` 或仅含注释的 catch 虽能通过 lint 却会静默吞掉未预期渲染或运行期故障），必须由行为测试与人工评审兜底。
