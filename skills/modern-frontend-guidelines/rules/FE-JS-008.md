# FE-JS-008 · Use strict equality by default; reserve == null for ordinary business values

**执行摘要** 默认使用严格相等，判空只对普通业务值用 == null。

> v1.0.1 · 【强制】 · Use strict equality by default. Ordinary nullish checks exclude document.all from their domain. ESLint smart exemptions do not guarantee coercion-free comparisons.

**适用** 宿主 browser/node/worker/universal；阶段 authoring/build/ssr/client-runtime/test；语言 javascript/typescript (ES2022+)

**场景信号** 常规相等性比较与空值判定

## 正文规定

1. **默认使用严格相等（`===` / `!==`），杜绝隐式类型转换比较**：
   - 常规值比较必须使用 `===` 与 `!==`，禁止依赖 `==` / `!=` 触发字符串、布尔与数字之间的隐式类型转换；
   - **普通业务值判空**。排除带 `[[IsHTMLDDA]]` 内部槽的对象后，`value == null` 等价于 `value === null || value === undefined`。判非空的 `value != null` 等价于 `value !== null && value !== undefined`。对可能包含浏览器 `document.all` 的输入，必须使用严格双判。
   - **工具边界**。ESLint 的 `eqeqeq: ['error', 'smart']` 放行与 `null` 字面量比较、`typeof` 比较和两个同类型字面量比较。手册仍要求后两类使用严格比较。数值输入下，`typeof value == new String('number')` 可通过该规则且结果为真，改为 `===` 却为假。

## 验证方法

静态检查 + 浏览器测试 + 单元测试 + 人工评审（ESLint `eqeqeq`） · 部分自动覆盖（需辅以测试/人工评审）

- 检查判空输入是否可能包含 document.all，其余比较包括 typeof 均优先使用严格比较

**例外** 仅对不含 HTMLAllCollection 的普通业务值允许使用 x == null 判空或 x != null 判非空。

**关联规则** [FE-JS-002](./FE-JS-002.md)、[FE-JS-009](./FE-JS-009.md)、[FE-TS-001](./FE-TS-001.md)、[FE-GEN-001](./FE-GEN-001.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-JS-008 原条款](../references/02-javascript-typescript.md#fe-js-008)，读到下一条规则前停止。
