# FE-TS-002 · Narrow unknown external data with discriminated unions and disallow explicit any escape hatches

**执行摘要** 未知数据使用 unknown 与可辨识联合收窄，禁止显式 any 逃逸检查。

> v1.0.1 · 【强制】 · Type untrusted external or dynamic payloads as unknown, model mutually exclusive domain states with discriminated unions and exhaustive narrowing, and forbid explicit any annotations in application code.

**适用** 宿主 browser/node/worker/universal；阶段 authoring/build/ssr/client-runtime/test；语言 typescript (TypeScript 6.0 (strict))

**场景信号** 外部 JSON 响应、URL 查询串、postMessage 与 catch 异常载荷解析；异步请求状态机、错误枚举与多形态业务事件建模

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

## 验证方法

静态检查 + 类型检查 + 单元测试 + 人工评审（typescript-eslint `@typescript-eslint/no-explicit-any`、ESLint `no-restricted-syntax`、typescript-eslint `@typescript-eslint/ban-ts-comment`、typescript-eslint `@typescript-eslint/switch-exhaustiveness-check`、typescript-eslint `@typescript-eslint/no-unsafe-assignment`、typescript-eslint `@typescript-eslint/no-unsafe-call`、typescript-eslint `@typescript-eslint/no-unsafe-member-access`、typescript-eslint `@typescript-eslint/no-unsafe-argument`、typescript-eslint `@typescript-eslint/no-unsafe-return`） · 部分自动覆盖（需辅以测试/人工评审）

- 核查显式 any 与未经运行期校验的双重断言（checker 已拦，豁免须登记）
- 核查 JSON.parse、postMessage、localStorage、URL 参数与 catch 边界是否以 unknown 进入并收窄
- 核查类型谓词（value is T）内部是否逐项校验必填字段，未靠 truthy 放行畸形对象

**例外** 禁止显式 any 逃逸；仅底层类型擦除适配层或无类型库补丁可局部隔离豁免，不得泄露至公开 API。

**关联规则** [FE-TS-001](./FE-TS-001.md)、[FE-API-001](./FE-API-001.md)、[FE-TS-003](./FE-TS-003.md)、[FE-TS-005](./FE-TS-005.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-TS-002 原条款](../references/02-javascript-typescript.md#fe-ts-002)，读到下一条规则前停止。
