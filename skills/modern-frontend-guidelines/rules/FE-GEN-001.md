# FE-GEN-001 · Distinguish nullish coalescing (??) from logical OR (||) to avoid overwriting valid falsy values

**执行摘要** 正确区分空值合并（??）与逻辑或（||）避免误覆盖合法假值。

> v1.0.0 · 【强制】 · Use nullish coalescing (??) when falling back only on null or undefined so valid 0, false, or empty strings are preserved, while retaining || for intentional boolean or falsy fallbacks rather than banning || mechanically.

**适用** 宿主 browser/node/worker/universal；阶段 authoring/ssr/client-runtime/test；语言 javascript/typescript (ES2020+（??= 需 ES2021+ 或转译）/ TypeScript 6.0)

**场景信号** 配置项、数值阈值与分页偏移默认值回退；布尔功能开关与允许空字符串的可选字段读取

## 正文规定

1. 当逻辑意图是“仅在值为 `null` 或 `undefined` 时采用默认值”，必须使用 `??` 或在允许写回时使用 `??=`，不得使用逻辑或 `||` 代替，确保合法的 `0`、`false` 与空字符串 `""` 不会被静默覆盖。
2. 当逻辑意图是布尔条件短路，或业务明确要求将空字符串 `""`、数字 `0` 等假值一并回退时，**允许且应当使用 `||` 或显式条件判断**；**严禁机械禁止 `||`，严禁盲目将布尔表达式或有意过滤空串的 `||` 批量替换为 `??`**。
3. 需要对外部或解析得到的数值提供默认值时，须注意 `??` **不会**拦截 `NaN`；若输入可能产生 `NaN`，必须通过 `Number.isFinite(value)` 等显式数值校验后再回退。
4. 直接混用 `??` 与 `||`、`&&` 时必须加括号明确分组。使用 `??=`（ES2021 语法）前确认目标环境或编译链支持，ES2020 环境要么转译、要么改用 `??` 赋值。它可能写回原对象，读取只读配置时使用 `??`。

**先写清空值的含义。** 导出份数允许为 `0` 时，`count ?? 1` 保留禁用导出的选择。昵称若禁止空白，应先校验 `trim()` 的结果。把两个字段都写成 `value || fallback` 会悄悄改变请求，全部换成 `??` 又会让空白昵称通过。

## 验证方法

静态检查 + 人工评审（typescript-eslint `@typescript-eslint/prefer-nullish-coalescing`） · 部分自动覆盖（需辅以测试/人工评审）

- 核对数值（如 0 页码、0 延迟、0 折扣）、布尔开关（false）与允许清空的文本字段是否误用 || 导致被默认值覆盖
- 核对使用 ?? 兜底经 parseInt/Number 解析后的数值时，是否先用 Number.isFinite() 处理了 NaN（?? 不会对 NaN 回退）
- 确认评审中未机械禁止 ||，布尔条件组合与明确要求空串回退的文案逻辑保持清晰表达

**例外** 不机械禁止 ||；在布尔逻辑组合或业务明确要求把空字符串、0 等假值同样视为“未填写/无效”而回退默认值的场景下，允许继续使用 || 或更直观的显式条件判断。

**关联规则** [FE-JS-002](./FE-JS-002.md)、[FE-JS-008](./FE-JS-008.md)、[FE-TS-002](./FE-TS-002.md)、[FE-GEN-005](./FE-GEN-005.md)、[FE-TS-004](./FE-TS-004.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-GEN-001 原条款](../references/01-foundations-html-css.md#fe-gen-001)，读到下一条规则前停止。
