---
id: FE-TS-002
titleZh: 未知数据使用 unknown 与可辨识联合收窄，禁止显式 any 逃逸检查
titleEn: Narrow unknown external data with discriminated unions and disallow explicit any escape hatches
summaryEn: Type untrusted external or dynamic payloads as unknown, model mutually exclusive domain states with discriminated unions and exhaustive narrowing, and forbid explicit any annotations in application code.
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
    - 外部 JSON 响应、URL 查询串、postMessage 与 catch 异常载荷解析
    - 异步请求状态机、错误枚举与多形态业务事件建模
sources:
  - key: ts-eslint-no-explicit-any
    basis: 'typescript-eslint 8.76.0 的 @typescript-eslint/no-explicit-any 规则用于拦截源码中直接书写显式 any 类型注解，促使开发者在未知输入边界改用 unknown、具体联合类型或受约束泛型。'
    boundary: '该规则仅拦截显式书写的 any 注解，无法防止开发者通过未经运行期校验的双重断言（as unknown as Target）绕过类型收窄，也不能自动验证可辨识联合建模是否消除非法状态组合。'
  - key: ts-handbook-narrowing
    basis: 'TypeScript 官方手册 Narrowing 系统说明了基于控制流分析的类型收窄机制：包括 typeof、Array.isArray、instanceof、in 运算符、用户自定义类型谓词（value is T）、可辨识联合（discriminated unions）以及基于 never 的穷尽性检查。'
    boundary: '类型谓词（value is T）的正确性由开发者编写的运行期判断逻辑保证，TypeScript 编译器不会自动证明谓词函数体与返回类型完全等价，仍须由单元测试验证边界输入。'
  - key: ts-handbook-everyday-types
    basis: 'TypeScript 官方手册 Everyday Types 的类型断言一节明确指出：类型断言（as Type）属于编译期行为，不会在运行期生成任何类型校验代码；显式 any 关闭检查的危害由上面的 no-explicit-any 来源支撑。'
    boundary: '开启 TypeScript strict（含 noImplicitAny 与 useUnknownInCatchVariables）只能保护编译期类型传播，不能替代外部不可信数据的运行期守卫。'
verification:
  methods:
    - static
    - type
    - unit
    - manual
  coverage: partial
  coverageSummary: 'no-explicit-any 拦截显式 any（含 as any）；选择器查双重断言 as unknown as X（只开应用源码，测试块 off）；ban-ts-comment 查 @ts-ignore/@ts-nocheck（带说明的 @ts-expect-error 放行，覆盖 TS/TSX/Vue script）；switch-exhaustiveness-check 只开应用源码查可辨识联合 switch 漏分支；no-unsafe-* 五键 warn 只开应用源码提醒 any 扩散（赋值/调用/成员访问/传参/返回）。隐式 any 与 unknown 收窄靠 strict 与单测；可辨识联合建模完整性、warn 命中是否真缺陷仍靠评审。'
  checkers:
    - tool: typescript-eslint
      ruleKey: '@typescript-eslint/no-explicit-any'
      configRef: eslint.config.mjs
      optionsSummary: "'error'（覆盖全部 TS 生产源码、测试与夹具）"
      severity: error
      requireTypeInfo: false
      targetScopes:
        - app-ts
        - unit-test-ts
      targetPaths:
        - examples/rule-explorer/src/contracts.ts
        - tests/unit/contracts.test.ts
    - tool: ESLint
      ruleKey: no-restricted-syntax
      configRef: eslint.config.mjs
      optionsSummary: "'error' 选择器切片（双重断言 TSAsExpression 嵌套；只开应用源码，测试块 off）"
      severity: error
      requireTypeInfo: false
      targetScopes:
        - app-ts
        - react-tsx
        - vue-sfc
      targetPaths:
        - examples/rule-explorer/src/controller.ts
        - examples/react-next/src/components/RuleChecklistClient.tsx
        - examples/vue-nuxt/app/app.vue
      excludedScopes:
        - unit-test-ts
    - tool: typescript-eslint
      ruleKey: '@typescript-eslint/ban-ts-comment'
      configRef: eslint.config.mjs
      optionsSummary: "'error' 默认配置（@ts-expect-error 须带说明；覆盖 TS/TSX/Vue script 与夹具）"
      severity: error
      requireTypeInfo: false
      targetScopes:
        - app-ts
        - unit-test-ts
        - react-tsx
        - vue-sfc
      targetPaths:
        - examples/rule-explorer/src/controller.ts
        - tests/unit/contracts.test.ts
        - examples/react-next/src/components/RuleChecklistClient.tsx
        - examples/vue-nuxt/app/app.vue
    - tool: typescript-eslint
      ruleKey: '@typescript-eslint/switch-exhaustiveness-check'
      configRef: eslint.config.mjs
      optionsSummary: "'error' 默认配置（只开应用源码与夹具，测试块 off）"
      severity: error
      requireTypeInfo: true
      targetScopes:
        - app-ts
      targetPaths:
        - examples/rule-explorer/src/controller.ts
      excludedScopes:
        - unit-test-ts
    - tool: typescript-eslint
      ruleKey: '@typescript-eslint/no-unsafe-assignment'
      configRef: eslint.config.mjs
      optionsSummary: "'warn'（只开应用源码与夹具，测试块 off；warn 不拦 CI，靠评审确认）"
      severity: warn
      requireTypeInfo: true
      targetScopes:
        - app-ts
      targetPaths:
        - examples/rule-explorer/src/controller.ts
      excludedScopes:
        - unit-test-ts
    - tool: typescript-eslint
      ruleKey: '@typescript-eslint/no-unsafe-call'
      configRef: eslint.config.mjs
      optionsSummary: "'warn'（只开应用源码与夹具，测试块 off；warn 不拦 CI，靠评审确认）"
      severity: warn
      requireTypeInfo: true
      targetScopes:
        - app-ts
      targetPaths:
        - examples/rule-explorer/src/controller.ts
      excludedScopes:
        - unit-test-ts
    - tool: typescript-eslint
      ruleKey: '@typescript-eslint/no-unsafe-member-access'
      configRef: eslint.config.mjs
      optionsSummary: "'warn'（只开应用源码与夹具，测试块 off；warn 不拦 CI，靠评审确认）"
      severity: warn
      requireTypeInfo: true
      targetScopes:
        - app-ts
      targetPaths:
        - examples/rule-explorer/src/controller.ts
      excludedScopes:
        - unit-test-ts
    - tool: typescript-eslint
      ruleKey: '@typescript-eslint/no-unsafe-argument'
      configRef: eslint.config.mjs
      optionsSummary: "'warn'（只开应用源码与夹具，测试块 off；warn 不拦 CI，靠评审确认）"
      severity: warn
      requireTypeInfo: true
      targetScopes:
        - app-ts
      targetPaths:
        - examples/rule-explorer/src/controller.ts
      excludedScopes:
        - unit-test-ts
    - tool: typescript-eslint
      ruleKey: '@typescript-eslint/no-unsafe-return'
      configRef: eslint.config.mjs
      optionsSummary: "'warn'（只开应用源码与夹具，测试块 off；warn 不拦 CI，靠评审确认）"
      severity: warn
      requireTypeInfo: true
      targetScopes:
        - app-ts
      targetPaths:
        - examples/rule-explorer/src/controller.ts
      excludedScopes:
        - unit-test-ts
  fixtures:
    - fixtures/lint/compliant/fe-ts-002-unknown-narrowing.ts
    - fixtures/lint/violations/fe-ts-002-explicit-any.ts
    - fixtures/lint/compliant/fe-ts-002-double-assertion.ts
    - fixtures/lint/violations/fe-ts-002-double-assertion.ts
    - fixtures/lint/compliant/fe-ts-002-ban-ts-comment.ts
    - fixtures/lint/violations/fe-ts-002-ban-ts-comment.ts
    - fixtures/lint/compliant/fe-ts-002-switch-exhaustiveness.ts
    - fixtures/lint/violations/fe-ts-002-switch-exhaustiveness.ts
    - fixtures/lint/compliant/fe-ts-002-unsafe-assignment.ts
    - fixtures/lint/violations/fe-ts-002-unsafe-assignment.ts
    - fixtures/lint/compliant/fe-ts-002-unsafe-call.ts
    - fixtures/lint/violations/fe-ts-002-unsafe-call.ts
    - fixtures/lint/compliant/fe-ts-002-unsafe-member-access.ts
    - fixtures/lint/violations/fe-ts-002-unsafe-member-access.ts
    - fixtures/lint/compliant/fe-ts-002-unsafe-argument.ts
    - fixtures/lint/violations/fe-ts-002-unsafe-argument.ts
    - fixtures/lint/compliant/fe-ts-002-unsafe-return.ts
    - fixtures/lint/violations/fe-ts-002-unsafe-return.ts
  tests:
    - scripts/verify-fixtures.mjs
    - tests/unit/contracts.test.ts
  manualReviewPoints:
    - 核查显式 any 与未经运行期校验的双重断言（checker 已拦，豁免须登记）
    - '核查 JSON.parse、postMessage、localStorage、URL 参数与 catch 边界是否以 unknown 进入并收窄'
    - 核查类型谓词（value is T）内部是否逐项校验必填字段，未靠 truthy 放行畸形对象
    - 核查互斥业务状态（加载中/成功/失败、不同事件类型）是否采用带字面量判别字段的可辨识联合并配合 never 穷尽检查
exceptions:
  allowed: true
  summary: '禁止显式 any 逃逸；仅底层类型擦除适配层或无类型库补丁可局部隔离豁免，不得泄露至公开 API。'
  conditions:
    - '底层泛型高阶函数或第三方无类型 JS 库补丁确因逆变/条件类型擦除限制而无法用 unknown 或 never[] 表达时，允许在独立隔离的适配文件中局部使用，并紧邻说明原因及退出条件'
    - '隔离适配层对外暴露的函数签名、返回值与领域模型仍须收敛为精确类型或 unknown，严禁向业务模块透传 any'
    - '豁免处须带理由写 eslint-disable-next-line 登记，不得整文件关闭 checker'
  approvalAndVerification: '局部底层豁免须经人工代码评审批准，并通过 tsc --noEmit 与边界输入单元测试验证外部异常数据不会击穿适配层。'
relatedRules:
  - FE-TS-001
  - FE-API-001
  - FE-TS-003
  - FE-TS-005
keywords:
  zh:
    - unknown类型
    - 禁止any
    - 类型收窄
    - 可辨识联合
    - 穷尽性检查
    - 类型谓词
  en:
    - unknown type
    - no-explicit-any
    - type narrowing
    - discriminated union
    - exhaustiveness check
    - type predicate
---

## 正文规定

1. **未知或不可信输入必须标注为 `unknown` 并经运行期收窄后再消费**：
   - 缺少可信结构的载荷（包括 `JSON.parse()` 结果、`fetch` 返回的未验证 JSON、`window.postMessage` 消息、第三方动态回调参数与捕获的未知异常）必须以 `unknown` 承接。已知为 `string | null` 的存储原文可保留精确类型，解析后仍须验证；
   - 在读取属性或调用方法前，必须通过 `typeof`、`Array.isArray`、`instanceof`、`in`、受测试覆盖的类型谓词（`value is T`）或结构化解析器将其安全收窄为具体领域类型（与 `FE-API-001` 保持一致）。
2. **禁止在业务代码中使用显式 `any` 或无校验断言逃逸类型检查**：
   - 禁止在参数、变量、返回值、泛型实参（如 `Promise<any>`、`Record<string, any>`、`any[]`）中书写显式 `any`；
   - 禁止用“把 `: any` 机械替换成 `as TargetType` 或 `as unknown as TargetType`”的方式糊弄静态检查，因为依据 TypeScript Everyday Types，类型断言在编译后完全擦除，不产生任何运行期防护。
3. **使用可辨识联合（Discriminated Unions）与 `never` 穷尽性检查建模互斥状态**：
   - 对异步加载态（`idle` / `loading` / `ready` / `error`）、错误分类或事件消息分发，应使用带字面量判别键（如 `kind` 或 `status`）的联合类型替代多个彼此独立的布尔标志位，并在 `switch` 默认分支使用 `never` 辅助函数保证新增分支在编译期即被发现。

**把形状检查和业务判断分开。** 网络返回 `{ kind: "ready", rows: [null] }` 时，识别 `kind`、验证 `Array.isArray(rows)` 仍不够。逐项检查对象非空、必填字段与数值范围，区分合法空数组和无法解析的响应。

## 原因与典型错误后果

- **`any` 的传染性失明**：与安全顶层类型 `unknown` 不同，`any` 会同时关闭入参与出参的双向类型检查，并沿着函数返回值和解构赋值默默传染至下游模块，使本可在编译期暴露的字段更名、空引用与参数错序沦为线上 `TypeError: Cannot read properties of undefined`。
- **脆弱的多布尔状态包**：若用 `{ isLoading: boolean; error?: string; data?: Rule }` 建模状态，类型系统允许同时出现 `isLoading: true`、`error: '超时'` 与 `data: oldRule` 的矛盾组合，渲染层只能靠层层防御性 `if` 猜状态；改用可辨识联合后，非法状态在类型层面即不可构造。
- **伪安全类型断言**：将 `const data: any = JSON.parse(raw)` 仅改为 `const data = JSON.parse(raw) as UserProfile` 虽能逃过 `no-explicit-any`，但外部缺失字段时依旧会在运行期崩溃。

## 正例

```ts
export type SyncMessage =
  | { readonly kind: 'rule-updated'; readonly ruleId: string; readonly version: number }
  | { readonly kind: 'sync-failed'; readonly retryable: boolean; readonly reason: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseSyncMessage(payload: unknown): SyncMessage | null {
  if (!isRecord(payload) || typeof payload.kind !== 'string') {
    return null;
  }

  if (
    payload.kind === 'rule-updated' &&
    typeof payload.ruleId === 'string' &&
    payload.ruleId.trim().length > 0 &&
    typeof payload.version === 'number' &&
    Number.isInteger(payload.version) &&
    payload.version >= 1
  ) {
    return {
      kind: 'rule-updated',
      ruleId: payload.ruleId,
      version: payload.version
    };
  }

  if (
    payload.kind === 'sync-failed' &&
    typeof payload.retryable === 'boolean' &&
    typeof payload.reason === 'string'
  ) {
    return {
      kind: 'sync-failed',
      retryable: payload.retryable,
      reason: payload.reason
    };
  }

  return null;
}

function assertNever(_unexpected: never): never {
  throw new Error('未处理的同步消息分支');
}

export function describeSyncMessage(message: SyncMessage): string {
  switch (message.kind) {
    case 'rule-updated':
      return `规则 ${message.ruleId} 已更新至 v${message.version}`;
    case 'sync-failed':
      return message.retryable
        ? `同步失败（可重试）：${message.reason}`
        : `同步失败：${message.reason}`;
    default:
      return assertNever(message);
  }
}
```

## 反例

```ts
// 违规一：显式 any 关闭全部类型检查，字段拼写错误与空值访问在编译期完全静默
export function handleSyncMessageBad(payload: any): string {
  if (payload.kind === 'rule-updated') {
    return `规则 ${payload.ruleId.toUpperCase()} 版本 ${payload.verison}`;
  }
  return payload.reason.trim();
}

// 违规二：用无校验 as 断言假装替代 any，编译擦除后对畸形输入同样在运行期崩溃
export function parseSyncMessageFakeSafe(raw: string): { kind: 'rule-updated'; ruleId: string } {
  return JSON.parse(raw) as { kind: 'rule-updated'; ruleId: string };
}
```

## 例外与不适用条件

- 极少数底层类型工具或无类型第三方库声明适配层若因函数参数逆变或条件类型推导限制确实无法用 `unknown` 表达，可在独立隔离的适配模块中局部豁免，并附带解释注释，但对外导出类型严禁暴露 `any`。checker 是覆盖全部 TS 源码的 `no-explicit-any: 'error'`，豁免处须带理由写 `eslint-disable-next-line @typescript-eslint/no-explicit-any -- <原因与退出条件>` 登记，不得整文件关闭。
- 纯 JavaScript 文件不具备 TypeScript 静态类型检查，应通过运行期防御性校验（`FE-API-001`、`FE-JS-008`）与单元测试兜底。

## 检查方式与覆盖边界

先给 `SyncMessage` 增加第三个变体，漏写分支时应在 `assertNever(message)` 处报类型错误。再从网络输入加入未知标签、缺字段、数组中的坏项及合法的零值。前几项应进入协议错误分支并保留诊断位置，最后一项正常显示。类型谓词声明本身无法证明函数体正确。

- **静态检查（`static`）**：本仓在 `eslint.config.mjs` 显式启用 `@typescript-eslint/no-explicit-any: 'error'`（含 `as any`）、双重断言选择器（只开应用源码）、`ban-ts-comment`、`switch-exhaustiveness-check`（只开应用源码）与 `no-unsafe-*` 五键 `warn`（只开应用源码），并通过 `fixtures/lint/` 正反例夹具及 `scripts/verify-fixtures.mjs` 生产路径核对持续验证。
- **类型检查（`type`）**：本仓 `tsconfig.app.json`、`tsconfig.node.json` 与 `tsconfig.fixtures.json` 均启用 `strict: true`（包含 `noImplicitAny` 与 `useUnknownInCatchVariables`），编译期阻止隐式 `any` 及未收窄的 `unknown` 属性访问。
- **单元测试（`unit`）**：`tests/unit/contracts.test.ts` 对外部 `unknown` 载荷的运行期收窄解析器进行正向与畸形边界输入测试，证明运行期类型守卫真实有效。
- **人工评审边界（`manual`）**：自定义类型谓词 `value is T` 内部逻辑的严密性、可辨识联合的状态建模质量与 `no-unsafe-*` warn 命中是否真缺陷，仍须由单元测试与人工评审持续把关。
