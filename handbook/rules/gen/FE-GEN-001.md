---
id: FE-GEN-001
titleZh: 正确区分空值合并（??）与逻辑或（||）避免误覆盖合法假值
titleEn: Distinguish nullish coalescing (??) from logical OR (||) to avoid overwriting valid falsy values
summaryEn: Use nullish coalescing (??) when falling back only on null or undefined so valid 0, false, or empty strings are preserved, while retaining || for intentional boolean or falsy fallbacks rather than banning || mechanically.
level: 强制
chapter: '01'
domain: GEN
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
    - ssr
    - client-runtime
    - test
  languages:
    - javascript
    - typescript
  languageVersion: ES2020+（??= 需 ES2021+ 或转译）/ TypeScript 6.0
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 配置项、数值阈值与分页偏移默认值回退
    - 布尔功能开关与允许空字符串的可选字段读取
sources:
  - key: ecma-nullish-coalescing
    basis: 'ECMA-262（第 17 版，ECMAScript 2026）13.13 Binary Logical Operators 规定：空值合并运算符 ?? 仅在左操作数为 undefined 或 null 时求值右操作数，从而保留 0、-0、0n、false、"" 与 NaN；逻辑或运算符 || 基于 ToBoolean 真假值短路，任何假值都会触发右操作数回退。'
    boundary: '规范同时定义了 ?? 与 || 各自的合法求值语义，且规定 ?? 与 || / && 混用时必须使用括号显式分组。两者各有适用场景，严禁将本条理解为机械禁止 || 或要求把所有布尔/假值回退一律替换为 ??。'
  - key: lx-engineering-policy
    basis: '在读取配置参数、数值限制、开关状态与用户可清空字段时，要求按数据契约显式选择 ??（仅缺失回退）或 ||（真假值回退），可避免 0、false、"" 被静默覆盖为默认值。'
    boundary: '本条聚焦默认值回退语义的正确性；对于 NaN 等非空非法数值，?? 不会触发回退，仍需配合 Number.isFinite() 等显式范围校验。'
verification:
  methods:
    - static
    - manual
  coverage: partial
  coverageSummary: 'prefer-nullish-coalescing 以 warn 提醒数值/布尔的 || 回退（ignorePrimitives string 放行有意空串回退、ignoreTernaryTests 放行三元测试），覆盖 app 与 tests 的 TS 块及夹具；是否应针对空串/布尔假值回退仍依赖业务语义，warn 命中靠评审逐条确认，不拦 CI。'
  checkers:
    - tool: typescript-eslint
      ruleKey: '@typescript-eslint/prefer-nullish-coalescing'
      configRef: eslint.config.mjs
      optionsSummary: "['warn', { ignorePrimitives: { string: true }, ignoreTernaryTests: true }]（warn 不拦 CI，靠评审确认）"
      severity: warn
      requireTypeInfo: true
      requiredOptions:
        ignoreTernaryTests: true
      targetScopes:
        - app-ts
        - unit-test-ts
      targetPaths:
        - examples/rule-explorer/src/controller.ts
        - tests/unit/contracts.test.ts
  fixtures:
    - fixtures/lint/compliant/fe-gen-001-prefer-nullish.ts
    - fixtures/lint/violations/fe-gen-001-prefer-nullish.ts
  tests:
    - scripts/verify-fixtures.mjs
  manualReviewPoints:
    - 核对数值（如 0 页码、0 延迟、0 折扣）、布尔开关（false）与允许清空的文本字段是否误用 || 导致被默认值覆盖
    - 核对使用 ?? 兜底经 parseInt/Number 解析后的数值时，是否先用 Number.isFinite() 处理了 NaN（?? 不会对 NaN 回退）
    - 确认评审中未机械禁止 ||，布尔条件组合与明确要求空串回退的文案逻辑保持清晰表达
    - 确认 ?? 与 || / && 组合使用时已用括号明确求值优先级
exceptions:
  allowed: true
  summary: '不机械禁止 ||；在布尔逻辑组合或业务明确要求把空字符串、0 等假值同样视为“未填写/无效”而回退默认值的场景下，允许继续使用 || 或更直观的显式条件判断。'
  conditions:
    - '布尔条件短路组合（例如 isOwner || hasReviewerRole）属于逻辑运算而非空值默认值回退，应使用 ||，禁止强行改为 ??'
    - '业务展示文案明确要求把空字符串或纯空白字符串回退为占位文本时（例如 title.trim() || "未命名规则"），允许使用 ||'
    - '业务上 0 明确属于非法配置（例如正整数分页大小或最小重试间隔）时，应优先使用显式范围校验（Number.isSafeInteger(n) && n > 0 ? n : defaultSize），不能只用 || 过滤负数和小数'
  approvalAndVerification: '在代码评审中核对字段合法值域，并在单元测试中覆盖 0、false、""、null、undefined 与 NaN 等边界输入。'
relatedRules:
  - FE-JS-002
  - FE-JS-008
  - FE-TS-002
  - FE-GEN-005
  - FE-TS-004
keywords:
  zh:
    - 空值合并
    - 逻辑或
    - 假值覆盖
    - 默认值回退
    - nullish
    - 零值丢失
    - 默认值覆盖
    - 变成默认值
    - 零值被替换
    - 空串被替换
  en:
    - nullish coalescing
    - logical or
    - falsy fallback
    - default value
    - zero value bug
---

## 正文规定

1. 当逻辑意图是“仅在值为 `null` 或 `undefined` 时采用默认值”，必须使用 `??` 或在允许写回时使用 `??=`，不得使用逻辑或 `||` 代替，确保合法的 `0`、`false` 与空字符串 `""` 不会被静默覆盖。
2. 当逻辑意图是布尔条件短路，或业务明确要求将空字符串 `""`、数字 `0` 等假值一并回退时，**允许且应当使用 `||` 或显式条件判断**；**严禁机械禁止 `||`，严禁盲目将布尔表达式或有意过滤空串的 `||` 批量替换为 `??`**。
3. 需要对外部或解析得到的数值提供默认值时，须注意 `??` **不会**拦截 `NaN`；若输入可能产生 `NaN`，必须通过 `Number.isFinite(value)` 等显式数值校验后再回退。
4. 直接混用 `??` 与 `||`、`&&` 时必须加括号明确分组。使用 `??=`（ES2021 语法）前确认目标环境或编译链支持，ES2020 环境要么转译、要么改用 `??` 赋值。它可能写回原对象，读取只读配置时使用 `??`。

**先写清空值的含义。** 导出份数允许为 `0` 时，`count ?? 1` 保留禁用导出的选择。昵称若禁止空白，应先校验 `trim()` 的结果。把两个字段都写成 `value || fallback` 会悄悄改变请求，全部换成 `??` 又会让空白昵称通过。

## 原因与典型错误后果

根据 ECMA-262（第 17 版，`13.13 Binary Logical Operators`）：

- `a ?? b` 仅当 `a` 严格为 `null` 或 `undefined` 时才求值并返回 `b`；`0`、`-0`、`0n`、`false`、`""` 与 `NaN` 均会原样返回。
- `a || b` 会对 `a` 执行 `ToBoolean(a)` 转换，所有假值（`false`、`0`、`-0`、`0n`、`""`、`NaN`、`null`、`undefined`）都会短路进入右侧默认值 `b`。

在真实前端工程中混淆两者的典型后果包括：

- **布尔开关失灵**：用户显式传入 `{ enableCache: false }`，若组件写成 `options.enableCache || true`，开关被强行覆盖回 `true`，关闭功能完全失效；
- **合法零值被吞没**：分页索引 `pageIndex = 0`、防抖延迟 `debounceMs = 0`、商品库存 `stock = 0` 或折扣 `discount = 0` 在 `value || defaultValue` 下被替换成非零默认值，引发越界查询或计价错误；
- **用户清空内容无法保存**：表单允许用户将备注清空为 `""`，但代码写成 `draft.note || saved.note` 导致清空动作被旧值覆盖；
- **反向机械替换陷阱**：若团队机械规定“全部禁止 `||`”，将 `userInput.trim() || '未命名'` 强行改为 `userInput.trim() ?? '未命名'`，则会因为 `""` 不是 nullish 而导致页面渲染出空白标题。

## 正例

```ts
export interface SearchOptions {
  pageIndex?: number | null;
  debounceMs?: number | null;
  enableHighlight?: boolean | null;
  emptyPlaceholder?: string | null;
  displayTitle?: string | null;
}

export interface NormalizedSearchOptions {
  pageIndex: number;
  debounceMs: number;
  enableHighlight: boolean;
  emptyPlaceholder: string;
  displayTitle: string;
}

export function normalizeSearchOptions(input: SearchOptions): NormalizedSearchOptions {
  // 合规一：仅缺失时回退，保留合法的 0、false 与空字符串 ""
  // 这里是检索参数的容错，传错和未传都回默认；计价这类字段别照抄，传错应直接报错
  const rawPage = input.pageIndex ?? 0;
  const pageIndex = Number.isSafeInteger(rawPage) && rawPage >= 0 ? rawPage : 0;

  const rawDebounce = input.debounceMs ?? 200;
  const debounceMs = Number.isFinite(rawDebounce) && rawDebounce >= 0 ? rawDebounce : 200;

  const enableHighlight = input.enableHighlight ?? true;
  const emptyPlaceholder = input.emptyPlaceholder ?? '暂无结果';

  // 合规二：明确要求过滤空白字符串回退默认标题时，保留 || 语义清晰
  const trimmedTitle = (input.displayTitle ?? '').trim();
  const displayTitle = trimmedTitle || '默认检索视图';

  return {
    pageIndex,
    debounceMs,
    enableHighlight,
    emptyPlaceholder,
    displayTitle
  };
}
```

## 反例

```ts
export interface BadOptions {
  pageIndex?: number;
  debounceMs?: number;
  enableHighlight?: boolean;
  customNote?: string;
}

export function normalizeOptionsUnsafe(input: BadOptions, savedNote: string) {
  return {
    // 违规一：合法的 0ms 防抖会被 || 覆盖为 200ms
    debounceMs: input.debounceMs || 200,
    // 违规二：显式传入 false 会被 || 强制改写为 true
    enableHighlight: input.enableHighlight || true,
    // 违规三：用户主动清空备注（""）会被旧备注覆盖
    customNote: input.customNote || savedNote,
    // 违规四：机械将过滤空串的 || 改为 ??，导致 "" 无法回退默认标题
    label: (input.customNote ?? '').trim() ?? '无备注'
  };
}
```

## 例外与不适用条件

- 布尔条件判断（如 `if (isLoading || hasError)`、权限组合 `isAdmin || isMaintainer`）属于标准布尔逻辑短路，应使用 `||`，不属于本条要求改为 `??` 的对象。
- 业务上明确将 `""`（或 `trim()` 后的空串）视为“无展示内容”并需要回退默认展示文案时，使用 `trimmed || '默认值'` 清晰且合规。
- 若数值字段既不能为 `null`/`undefined` 也不能为 `NaN` 或负数，应使用显式数值守卫（如 `Number.isFinite(v) && v >= 0`），因为 `??` 不会拦截 `NaN`。

## 检查方式与覆盖边界

用缺字段、`null`、`0`、`false`、空串和纯空格逐项核对最终请求。缺省、显式清空和非法输入应按各自字段契约处理。

- **静态检查切片（`static`，`partial`，`warn`）**：`@typescript-eslint/prefer-nullish-coalescing` 以 `warn` 提醒数值/布尔的 `||` 回退（`ignorePrimitives: { string: true }` 放行有意空串回退、`ignoreTernaryTests` 放行三元测试），正反例夹具在 `fixtures/lint/`；warn 不拦 CI，命中须结合业务语义逐条确认是误覆盖合法假值还是有意回退，边界值仍靠评审与单测。
- **测试建议**：对接收配置对象、分页参数、开关布尔值与可清空文本的公共工具函数，应在单元测试中显式断言 `0`、`false`、`""`、`null`、`undefined` 与 `NaN` 的行为。
