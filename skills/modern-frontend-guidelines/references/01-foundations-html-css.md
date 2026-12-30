<!-- AUTO-GENERATED FILE: 由 scripts/generate.mjs 从 handbook/ 唯一事实源确定性生成，请勿直接手工修改。 -->

# 01-03 通用编程、语义 HTML 与现代 CSS

> 本切片由《现代前端开发手册（凌霄版）v1.0.1》唯一事实源自动生成，可完全离线使用。本文件共收录 **19** 条正式规则。返回索引请见 [SKILL.md](../SKILL.md) 或速查表 [11-gate-dictionary.md](11-gate-dictionary.md)。

| 规则 ID | 等级 | 章节 | 标题 | 检查与覆盖 |
| :--- | :--- | :--- | :--- | :--- |
| `FE-GEN-001` | 【强制】 | 01 | 正确区分空值合并（??）与逻辑或（\|\|）避免误覆盖合法假值 | 静态检查 + 人工评审（typescript-eslint `@typescript-eslint/prefer-nullish-coalescing`） |
| `FE-GEN-002` | 【推荐】 | 01 | 保持语义化命名、收敛魔法常量与分支嵌套，注释说明意图与边界 | 人工评审 |
| `FE-GEN-003` | 【推荐】 | 01 | 让判断可重复执行，把写入留给明确的操作入口 | 人工评审 |
| `FE-GEN-004` | 【推荐】 | 01 | 按变化原因复用逻辑，避免无意义包装 | 人工评审 |
| `FE-GEN-005` | 【强制】 | 01 | 关键前置条件缺失时停止操作并区分原因 | 人工评审 |
| `FE-HTML-001` | 【强制】 | 02 | 普通业务表单中的按钮必须明确声明操作类型 | 静态检查 + 浏览器测试 + 人工评审（ESLint `no-restricted-syntax`、eslint-plugin-vue `vue/html-button-has-type`、angular-eslint `@angular-eslint/template/button-has-type`、eslint-plugin-svelte `svelte/button-has-type`） |
| `FE-HTML-002` | 【强制】 | 02 | 交互控件优先使用原生语义标签，并给出可编程名称、角色与真实状态 | 静态检查 + 浏览器测试 + 人工评审（ESLint `no-restricted-syntax`、angular-eslint `@angular-eslint/template/click-events-have-key-events`） |
| `FE-HTML-003` | 【推荐】 | 02 | 按内容层次组织标题，让页面可以按结构阅读 | 人工评审 |
| `FE-HTML-004` | 【强制】 | 02 | 按图片用途和媒体内容提供等价信息 | 静态检查 + 人工评审（ESLint `no-restricted-syntax`、eslint-plugin-vue `vue/no-restricted-syntax`、angular-eslint `@angular-eslint/template/alt-text`） |
| `FE-HTML-005` | 【强制】 | 02 | 把行导航与独立操作分开，区分事件传播和默认行为 | 静态检查 + 浏览器测试 + 人工评审（ESLint `no-restricted-syntax`） |
| `FE-HTML-006` | 【推荐】 | 02 | 让鼠标、回车和外部提交按钮共用表单入口 | 人工评审 |
| `FE-CSS-001` | 【强制】 | 03 | 避免无意义的重复普通属性声明 | 静态检查 + 人工评审（Stylelint `declaration-block-no-duplicate-properties`） |
| `FE-CSS-002` | 【强制】 | 03 | 禁止简写属性覆盖同块长写属性 | 静态检查 + 人工评审（Stylelint `declaration-block-no-shorthand-property-overrides`） |
| `FE-CSS-003` | 【推荐】 | 03 | 使用语义化 CSS 自定义属性与受控样式作用域 | 人工评审 |
| `FE-CSS-004` | 【推荐】 | 03 | 按内容选择 Flex 或 Grid，先验证最长的那一行 | 人工评审 |
| `FE-CSS-005` | 【推荐】 | 03 | 先找浮层的层叠上下文和裁剪祖先 | 人工评审 |
| `FE-CSS-006` | 【推荐】 | 03 | 让交互状态在换肤、触控和减少动效时仍可辨认 | 人工评审 |
| `FE-CSS-007` | 【参考】 | 03 | 移动端按视口变化与安全区域布置底部操作 | 人工评审 |
| `FE-CSS-008` | 【推荐】 | 03 | 用级联层管理层叠顺序，避免滥用 !important 与深层选择器 | 静态检查 + 人工评审（Stylelint `declaration-no-important`、Stylelint `selector-max-compound-selectors`、Stylelint `selector-max-id`） |

## 第 01 章 通用编程规约

<a id="fe-gen-001"></a>

### FE-GEN-001【强制】正确区分空值合并（??）与逻辑或（||）避免误覆盖合法假值

- **English**: Distinguish nullish coalescing (??) from logical OR (||) to avoid overwriting valid falsy values
- **Summary**: Use nullish coalescing (??) when falling back only on null or undefined so valid 0, false, or empty strings are preserved, while retaining || for intentional boolean or falsy fallbacks rather than banning || mechanically.
- **适用作用域**：宿主：browser / node / worker / universal；阶段：authoring / ssr / client-runtime / test；语言：javascript / typescript（ES2020+（??= 需 ES2021+ 或转译）/ TypeScript 6.0）；场景：配置项、数值阈值与分页偏移默认值回退；布尔功能开关与允许空字符串的可选字段读取
- **验证与门禁**：静态检查 + 人工评审（typescript-eslint `@typescript-eslint/prefer-nullish-coalescing`）（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-JS-002`、`FE-JS-008`、`FE-TS-002`、`FE-GEN-005`、`FE-TS-004`

#### 正文规定

1. 当逻辑意图是“仅在值为 `null` 或 `undefined` 时采用默认值”，必须使用 `??` 或在允许写回时使用 `??=`，不得使用逻辑或 `||` 代替，确保合法的 `0`、`false` 与空字符串 `""` 不会被静默覆盖。
2. 当逻辑意图是布尔条件短路，或业务明确要求将空字符串 `""`、数字 `0` 等假值一并回退时，**允许且应当使用 `||` 或显式条件判断**；**严禁机械禁止 `||`，严禁盲目将布尔表达式或有意过滤空串的 `||` 批量替换为 `??`**。
3. 需要对外部或解析得到的数值提供默认值时，须注意 `??` **不会**拦截 `NaN`；若输入可能产生 `NaN`，必须通过 `Number.isFinite(value)` 等显式数值校验后再回退。
4. 直接混用 `??` 与 `||`、`&&` 时必须加括号明确分组。使用 `??=`（ES2021 语法）前确认目标环境或编译链支持，ES2020 环境要么转译、要么改用 `??` 赋值。它可能写回原对象，读取只读配置时使用 `??`。

**先写清空值的含义。** 导出份数允许为 `0` 时，`count ?? 1` 保留禁用导出的选择。昵称若禁止空白，应先校验 `trim()` 的结果。把两个字段都写成 `value || fallback` 会悄悄改变请求，全部换成 `??` 又会让空白昵称通过。

#### 原因与典型错误后果

根据 ECMA-262（第 17 版，`13.13 Binary Logical Operators`）：

- `a ?? b` 仅当 `a` 严格为 `null` 或 `undefined` 时才求值并返回 `b`；`0`、`-0`、`0n`、`false`、`""` 与 `NaN` 均会原样返回。
- `a || b` 会对 `a` 执行 `ToBoolean(a)` 转换，所有假值（`false`、`0`、`-0`、`0n`、`""`、`NaN`、`null`、`undefined`）都会短路进入右侧默认值 `b`。

在真实前端工程中混淆两者的典型后果包括：

- **布尔开关失灵**：用户显式传入 `{ enableCache: false }`，若组件写成 `options.enableCache || true`，开关被强行覆盖回 `true`，关闭功能完全失效；
- **合法零值被吞没**：分页索引 `pageIndex = 0`、防抖延迟 `debounceMs = 0`、商品库存 `stock = 0` 或折扣 `discount = 0` 在 `value || defaultValue` 下被替换成非零默认值，引发越界查询或计价错误；
- **用户清空内容无法保存**：表单允许用户将备注清空为 `""`，但代码写成 `draft.note || saved.note` 导致清空动作被旧值覆盖；
- **反向机械替换陷阱**：若团队机械规定“全部禁止 `||`”，将 `userInput.trim() || '未命名'` 强行改为 `userInput.trim() ?? '未命名'`，则会因为 `""` 不是 nullish 而导致页面渲染出空白标题。

#### 正例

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

#### 反例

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

#### 例外与检查边界

- 布尔条件判断（如 `if (isLoading || hasError)`、权限组合 `isAdmin || isMaintainer`）属于标准布尔逻辑短路，应使用 `||`，不属于本条要求改为 `??` 的对象。
- 业务上明确将 `""`（或 `trim()` 后的空串）视为“无展示内容”并需要回退默认展示文案时，使用 `trimmed || '默认值'` 清晰且合规。
- 若数值字段既不能为 `null`/`undefined` 也不能为 `NaN` 或负数，应使用显式数值守卫（如 `Number.isFinite(v) && v >= 0`），因为 `??` 不会拦截 `NaN`。

用缺字段、`null`、`0`、`false`、空串和纯空格逐项核对最终请求。缺省、显式清空和非法输入应按各自字段契约处理。

- **静态检查切片（`static`，`partial`，`warn`）**：`@typescript-eslint/prefer-nullish-coalescing` 以 `warn` 提醒数值/布尔的 `||` 回退（`ignorePrimitives: { string: true }` 放行有意空串回退、`ignoreTernaryTests` 放行三元测试），正反例夹具在 `fixtures/lint/`；warn 不拦 CI，命中须结合业务语义逐条确认是误覆盖合法假值还是有意回退，边界值仍靠评审与单测。
- **测试建议**：对接收配置对象、分页参数、开关布尔值与可清空文本的公共工具函数，应在单元测试中显式断言 `0`、`false`、`""`、`null`、`undefined` 与 `NaN` 的行为。

#### 依据与边界

- STANDARD · Ecma International — ECMA-262 17th edition (13.13 Binary Logical Operators: ?? vs ||)（2026-12-27）。ECMA-262（第 17 版，ECMAScript 2026）13.13 Binary Logical Operators 规定：空值合并运算符 ?? 仅在左操作数为 undefined 或 null 时求值右操作数，从而保留 0、-0、0n、false、"" 与 NaN；逻辑或运算符 || 基于 ToBoolean 真假值短路，任何假值都会触发右操作数回退。 规范同时定义了 ?? 与 || 各自的合法求值语义，且规定 ?? 与 || / && 混用时必须使用括号显式分组。两者各有适用场景，严禁将本条理解为机械禁止 || 或要求把所有布尔/假值回退一律替换为 ??。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。在读取配置参数、数值限制、开关状态与用户可清空字段时，要求按数据契约显式选择 ??（仅缺失回退）或 ||（真假值回退），可避免 0、false、"" 被静默覆盖为默认值。 本条聚焦默认值回退语义的正确性；对于 NaN 等非空非法数值，?? 不会触发回退，仍需配合 Number.isFinite() 等显式范围校验。

#### 人工评审要点

- 核对数值（如 0 页码、0 延迟、0 折扣）、布尔开关（false）与允许清空的文本字段是否误用 || 导致被默认值覆盖
- 核对使用 ?? 兜底经 parseInt/Number 解析后的数值时，是否先用 Number.isFinite() 处理了 NaN（?? 不会对 NaN 回退）
- 确认评审中未机械禁止 ||，布尔条件组合与明确要求空串回退的文案逻辑保持清晰表达
- 确认 ?? 与 || / && 组合使用时已用括号明确求值优先级

---

<a id="fe-gen-002"></a>

### FE-GEN-002【推荐】保持语义化命名、收敛魔法常量与分支嵌套，注释说明意图与边界

- **English**: Maintain semantic naming, named constants, shallow branching, and intent-focused comments
- **Summary**: Use domain-clear names, extract unexplained magic constants, flatten deep conditional nesting with guard clauses, and write comments explaining intent, invariants, and boundaries rather than restating code syntax.
- **适用作用域**：宿主：browser / node / worker / universal；阶段：authoring / test；语言：javascript / typescript / html / css；场景：业务逻辑编排、状态转换与公共工具模块编写；团队长期维护与 AI 智能体协同生成代码评审
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-GEN-001`、`FE-ARCH-001`、`FE-GEN-003`、`FE-GEN-004`

#### 正文规定

1. **语义化命名**：
   - 标识符应直接反映业务概念、行为意图与必要计量单位：布尔变量与谓词优先采用 `is*`、`has*`、`can*`、`should*` 等肯定表达（避免双重否定如 `!isNotDisabled`）；函数名使用动词短语表达主动作；带时间、体积或数量单位的变量与常量附带单位后缀（如 `timeoutMs`、`maxPayloadBytes`）。
   - 避免在非局部微型作用域中使用晦涩缩写或无信息量占位名（如 `info2`、`flag`、`tempObj`、`handleClick2`）。
2. **收敛魔法常量**：
   - 对承载业务规则、协议约束、防抖/超时阈值或跨处复用的原始数字与字符串字面量，提取为具名常量（集中定义于模块顶部或领域常量模块），使修改点唯一且意图自明。
3. **控制分支嵌套与函数职责**：
   - 在前置校验、权限拦截与边界退化场景优先使用**卫语句（早返回 / `continue`）**，将核心主流程保持在低缩进层级；当单个分支混合多个不相关职责时提取具名纯辅助函数。
4. **注释说明意图、不变量与边界，而非复述代码**：
   - 优先通过清晰的命名与结构实现自解释；当代码包含非显而易见的平台差异、并发时序不变量、安全边界、性能权衡或特意保留的兼容行为时，使用简短注释说明**为什么（Why）**以及**前提/边界**。
   - 重构逻辑时必须同步更新或删除失效注释，严禁保留与实现相矛盾的注释。

**区分展示值和协议单位。** 同样写“5 MB”，产品可能指 5,000,000 字节，也可能指 5 × 1024² 字节。先核对服务端上限，再统一常量、提示、边界样本。

#### 原因与典型错误后果

前端代码要同时经得起多人迭代、跨端调试和 AI Coding Agent 检索修改。命名晦涩、魔法数字散落、嵌套一层套一层，理解和改动的风险都会明显变高：

- **魔法值漂移**：同一套 `15000` 超时阈值或 `'pending_review'` 状态字面量复制粘贴在 5 个文件中，需求变更漏改一处即导致静默行为不一致；
- **条件分支失控**：4–5 层嵌套 `if / else` 伴随中间变量反复改写，评审者和 AI 均难以确认所有路径是否覆盖了清理与返回值边界；
- **噪音注释与失真注释**：诸如 `// 把 count 加 1` 的复述型注释毫无信息增量，而需求修改后未同步更新的过期注释会直接误导后续维护者做出错误改动。

#### 正例

```ts
const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(['application/pdf', 'image/png', 'image/jpeg']);

export interface UploadCandidate {
  readonly fileName: string;
  readonly mimeType: string;
  readonly sizeBytes: number;
  readonly isVirusScanPending: boolean;
}

export type ValidationOutcome =
  { readonly ok: true } | { readonly ok: false; readonly reason: string };

export function validateAttachmentCandidate(candidate: UploadCandidate | null): ValidationOutcome {
  if (candidate === null) {
    return { ok: false, reason: '请先选择待上传文件' };
  }

  if (candidate.isVirusScanPending) {
    return { ok: false, reason: '文件安全扫描尚未完成，请稍后提交' };
  }

  // 仅校验 MIME 白名单无法替代服务端魔数校验，此处用于提交前快速反馈
  if (!ALLOWED_MIME_TYPES.has(candidate.mimeType)) {
    return { ok: false, reason: `不支持的文件类型：${candidate.mimeType}` };
  }

  if (
    !Number.isSafeInteger(candidate.sizeBytes) ||
    candidate.sizeBytes <= 0 ||
    candidate.sizeBytes > MAX_ATTACHMENT_BYTES
  ) {
    return { ok: false, reason: '文件大小须大于 0 且不超过 5 MiB' };
  }

  return { ok: true };
}
```

#### 反例

```ts
// 违规一：参数、字段与返回值命名含糊，嵌套金字塔难以追踪边界
// 违规二：魔法字节数 5242880 与类型字符串散落分支中
// 违规三：复述语法的无效注释无助于理解业务边界
export function check(d: { n?: string; t?: string; s?: number; f?: boolean } | null): boolean {
  // 如果 d 存在
  if (d) {
    // 如果 f 不是 true
    if (!d.f) {
      if (d.t === 'application/pdf' || d.t === 'image/png' || d.t === 'image/jpeg') {
        if (d.s && d.s > 0) {
          if (d.s <= 5242880) {
            return true;
          } else {
            return false;
          }
        }
      }
    }
  }
  return false;
}
```

#### 例外与检查边界

- 本条为【推荐】级规范，不鼓励把 `0`、`1`、`100` 等自然算术基数抽成 `const ONE = 1` 式反效果常量。
- 算法实现中的领域通用单字母变量（如矩阵行列 `i`/`j`、二维坐标 `x`/`y`、贝塞尔曲线参数 `t`）以及与后端/第三方协议严格对齐的字段名无需强行重命名。
- 面向外部发布库的公共 API 可辅以简洁 JSDoc 说明契约与抛错条件，内部高度自明的短函数无需强行堆叠形式化注释模板。

- **仅人工评审（`manual-only`）**：静态复杂度指标（如圈复杂度、最大嵌套深度）虽可作为局部辅助提示，但无法衡量标识符是否贴合真实业务语义、常量命名是否准确或注释是否过时。
- **评审重点**：在 PR 审查与重构验收中重点检查新增公共 API 命名、带单位常量收敛、早返回清晰度以及边界注释与当前代码的一致性。

#### 依据与边界

- INDUSTRY · Google TypeScript Style Guide（2026-12-27）。Google TypeScript Style Guide（INDUSTRY 业界风格参考）在命名、注释与导出边界章节提出使用清晰可读的业务标识符、避免晦涩缩写，并让注释侧重解释代码未能直接表达的设计背景与边界约定。 该指南属于企业级 INDUSTRY 风格参考，绝非 ECMAScript 或 TypeScript 语言标准；本手册仅吸收其提升可读性与维护性的通用工程实践，不照搬其特定内部工具链约束。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。凌霄版将“收敛魔法常量、用卫语句降低嵌套层级、注释解释意图与约束而非复述语法”作为【推荐】级通用可读性实践，兼顾人类维护者与 AI Agent 对代码边界的准确理解。 本条属于【推荐】级风格与可维护性指导，不得机械化为“禁止一切字面量数字”或“强制每行写注释”等教条规则。

#### 人工评审要点

- 核对布尔值、函数与领域类型命名是否直接表达业务含义与单位，避免无意义缩写（如 data2、flag、tmp）
- 核对重复出现或承载业务/协议阈值的字面量（超时毫秒数、字节上限、状态码）是否已收敛为带单位后缀的具名常量
- 核对存在多层嵌套 if/else 的函数是否可通过卫语句（早返回）或拆分子函数降低认知负担
- 核对注释是否说明“为什么这样做”与关键边界条件，而非机械翻译代码语法或残留已过时的注释

---

<a id="fe-gen-003"></a>

### FE-GEN-003【推荐】让判断可重复执行，把写入留给明确的操作入口

- **English**: Separate repeatable decisions from commands
- **Summary**: Keep eligibility checks repeatable. Trigger writes once at the action boundary and distinguish failed follow-up work from the original outcome.
- **适用作用域**：宿主：browser / node / worker / universal；阶段：authoring / ssr / client-runtime / test；语言：javascript / typescript（ES2022+ / TypeScript 6.0）；场景：预览和提交共用校验，提交成功后还需刷新列表
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-GEN-002`、`FE-CMP-001`、`FE-API-002`

#### 正文规定

按钮可用性、预览和最终提交若依赖同一条件，提取只读判断。时间、权限快照等会改变结果的输入由调用方明确提供。判断函数不应清草稿、发请求、消费额度或弹通知。

把写入放在意图明确的入口。若写入已有成功回执，后续列表刷新失败只重试读取，并把刷新失败的原因带出来上报或展示，别只留一个 stale 标志。写入自身超时按 `FE-API-002` 查证结果。

#### 原因与典型错误后果

渲染和表单校验都可能多次执行。把扣减放进 `canReserve`，打开预览就可能耗尽库存。把写入和刷新包进同一层失败提示，会引导用户重复下单。

#### 正例

```ts
export function canReserve(remaining: number, amount: number) {
  return (
    Number.isSafeInteger(remaining) &&
    remaining >= 0 &&
    Number.isSafeInteger(amount) &&
    amount > 0 &&
    amount <= remaining
  );
}

// 调用方已按 FE-API-002 限制并发，reserve 只在确认成功时兑现。
export async function reserveAndRefresh(
  reserve: () => Promise<string>,
  reload: () => Promise<void>
) {
  const receipt = await reserve();
  try {
    await reload();
    return { receipt, stale: false };
  } catch (error) {
    // 显示回执，提供“刷新列表”；失败原因保留下来上报，别吞掉
    return { receipt, stale: true, refreshError: error };
  }
}
```

#### 反例

```ts
function canReserve(stock: { remaining: number }, amount: number) {
  if (stock.remaining < amount) return false;
  stock.remaining -= amount; // 每次评估按钮状态都会扣减
  return true;
}
```

#### 例外与检查边界

同一操作可以在一个短函数内完成。读写确需联动时，在命令内部执行并标明效果，避免多个入口分别实现。

连续运行预览与校验，库存应不变。让写入成功后刷新失败，再点恢复，写入仍应只有一次。

本仓未自动判定业务函数是否会写入，需追踪调用方和实际副作用。

#### 依据与边界

- INDUSTRY · Google TypeScript Style Guide（2026-12-27）。Google 建议缩小可能抛错的 try 块，便于识别故障来源。 企业风格参考，仅作辅助，不支撑「判断与写入分离」主条款，也不限制函数行数。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。把可重算的判断与写操作分开，按实际完成阶段决定恢复动作。 按副作用归属拆分，允许同一入口负责编排。

#### 人工评审要点

- 连续运行预览与校验，库存应不变。让写入成功后刷新失败，再点恢复，写入仍应只有一次。

---

<a id="fe-gen-004"></a>

### FE-GEN-004【推荐】按变化原因复用逻辑，避免无意义包装

- **English**: Share policies that change together
- **Summary**: Extract shared decisions when callers have the same contract. Keep similar-looking policies separate if they can change independently.
- **适用作用域**：宿主：browser / node / worker / universal；阶段：authoring / ssr / client-runtime / test；语言：javascript / typescript（ES2022+ / TypeScript 6.0）；场景：多入口校验、共享工具和业务阈值抽取
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-GEN-002`、`FE-CMP-002`、`FE-ARCH-001`

#### 正文规定

先列出调用者的输入、失败处理和规则负责人。两处都判定同一退款期限，就让两处引用同一个领域判断。头像与报表附件恰好都有大小上限，可共用字节校验，分别保留各自的限额。

新包装应解释自己承担的转换、约束或隔离职责。只有透传、改名，或必须传入页面名才能决定每一步的辅助层，优先移除或缩小。

#### 原因与典型错误后果

若把两个同为 2 MiB 的限额合并，放宽报表上传就会意外放宽头像限制。反过来，预览与发送分别抄写上限，又可能在等于上限时给出相反结果。

#### 正例

```ts
const avatarLimitBytes = 2 * 1024 ** 2;
const reportLimitBytes = 2 * 1024 ** 2;

function withinLimit(bytes: number, limit: number) {
  return Number.isSafeInteger(bytes) && bytes > 0 && bytes <= limit;
}
export const fitsAvatar = (bytes: number) => withinLimit(bytes, avatarLimitBytes);
export const fitsReport = (bytes: number) => withinLimit(bytes, reportLimitBytes);
// 报表预览和发送共用同一个 fitsReport 判断，不各抄一份上限
export const reportEntryPoints = { preview: fitsReport, send: fitsReport };
```

#### 反例

```ts
const globalFileLimit = 2 * 1024 ** 2;
const fits = (size: number) => Number.isSafeInteger(size) && size > 0 && size <= globalFileLimit;
const genericCheck = (size: number) => fits(size);
export const fitsReport = genericCheck;
export const fitsAvatar = genericCheck;
```

#### 例外与检查边界

第三方适配器或稳定公共入口可以刻意保持很薄。若透传层确实隔离供应商实现，保留调用契约和替换测试。

仅把报表上限调至 4 MiB，检查 3 MiB 文件在头像处仍被拒绝，在报表预览和发送处均获放行。

重复度工具不能判断规则是否同源，本仓依赖场景评审。

#### 依据与边界

- INDUSTRY · Google TypeScript Style Guide（2026-12-27）。描述性命名便于看清两个调用点分别承担的责任。 命名建议仅作辅助，不决定复用范围，也不支撑复用边界主条款。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。按契约及变更归属选择复用边界。 不以重复行数或调用次数设置门禁。

#### 人工评审要点

- 仅把报表上限调至 4 MiB，检查 3 MiB 文件在头像处仍被拒绝，在报表预览和发送处均获放行。

---

<a id="fe-gen-005"></a>

### FE-GEN-005【强制】关键前置条件缺失时停止操作并区分原因

- **English**: Stop when a required decision is missing
- **Summary**: Keep unresolved, denied and allowed states distinct before consequential actions. Never let a missing field authorize a write.
- **适用作用域**：宿主：browser / node / worker / universal；阶段：authoring / ssr / client-runtime / test；语言：javascript / typescript（ES2022+ / TypeScript 6.0）；场景：审批、删除和批量操作所需前置条件可能迟到或缺失
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-GEN-001`、`FE-TS-002`、`FE-API-001`

#### 正文规定

决定能否删除、发布或扣减的必需数据缺失时，必须停止对应写入。区分尚未加载、加载失败、明确拒绝和允许，为可恢复状态提供重新获取入口。结论属于其他对象时单独算过期，别混进加载中或重试。禁止用 `?.`、宽松的否定条件或非空断言把未知当作成功。

操作入口再次核对当前对象与状态。权限来自已校验且与当前会话匹配的响应，服务端仍须检查请求本身。

#### 原因与典型错误后果

页面从甲切到乙，乙的权限还未返回。`canDelete !== false` 对 `undefined` 也成立，误放行的操作会在错误对象上发起请求。

#### 正例

```ts
type Access =
  | { state: 'loading'; id: string }
  | { state: 'error'; id: string }
  | { state: 'ready'; id: string; canDelete: boolean };

export function deleteAction(id: string, access: Access) {
  if (access.id !== id) return 'stale'; // 他对象的结论过期了，重新获取，别报加载中
  if (access.state === 'error') return 'retry';
  if (access.state === 'loading') return 'loading';
  return access.canDelete ? 'confirm' : 'denied';
}
```

#### 反例

```ts
export function mayDelete(access?: { canDelete?: boolean }) {
  return access?.canDelete !== false;
}
```

#### 例外与检查边界

非关键展示信息可以缺省。例如允许用占位图替代缺失头像，前提是不会据此决定身份或权限。

依次测试未返回、拒绝、失败、其他对象的允许和当前对象的允许。只有最后一种可进入确认，确认前写请求均为零。其他对象的结论应提示重新获取，不要显示成加载中或重试。

本仓未连接业务权限服务，需要人工核实状态与请求记录。

#### 依据与边界

- STANDARD · ECMA-262 — Optional chains（2026-12-27）。可选链可把空基值的读取短路为 undefined。 语言不会替业务决定缺失值的含义。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。关键写入依赖明确肯定结论，状态未知时提供恢复途径。 前端判断只控制交互，服务端仍需独立授权。

#### 人工评审要点

- 依次测试未返回、拒绝、失败、其他对象的允许和当前对象的允许。只有最后一种可进入确认，确认前写请求均为零。其他对象的结论应提示重新获取，不要显示成加载中或重试。

---

## 第 02 章 HTML、语义化与 DOM

<a id="fe-html-001"></a>

### FE-HTML-001【强制】普通业务表单中的按钮必须明确声明操作类型

- **English**: Explicitly declare the type attribute on buttons inside ordinary business forms
- **Summary**: Always declare an explicit type ("submit", "button", or "reset") on every &lt;button&gt; associated with an ordinary business form so non-submit actions never trigger unintended submission under HTML Auto state rules.
- **适用作用域**：宿主：browser；阶段：authoring / ssr / client-runtime；语言：html / typescript / javascript（HTML Living Standard）；浏览器说明：所有现代浏览器（基于 WHATWG HTML 4.10.6 标准行为）；command/commandfor 与可定制 select 例外须核对目标引擎是否已实现；场景：普通业务表单提交与重置；表单内清空、取消、筛选切换与展开等非提交操作
- **验证与门禁**：静态检查 + 浏览器测试 + 人工评审（ESLint `no-restricted-syntax`、eslint-plugin-vue `vue/html-button-has-type`、angular-eslint `@angular-eslint/template/button-has-type`、eslint-plugin-svelte `svelte/button-has-type`）（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-A11Y-001`、`FE-UX-001`、`FE-HTML-006`

#### 正文规定

1. 位于 `<form>` 元素内部，或通过 `form="<form-id>"` 属性与表单建立归属关系的 `<button>`，**必须显式声明合法的 `type` 属性**：
   - 执行表单提交的主动作按钮声明 `type="submit"`；
   - 执行清空条件、取消操作、切换筛选、折叠面板、重试请求等非提交动作的按钮声明 `type="button"`；
   - 仅当业务明确需要浏览器原生表单重置语义时，才声明 `type="reset"`（并评估误触风险）。
2. 会被复用到表单容器内部的可复用 UI 按钮组件（如筛选标签、清除图标按钮、密码显隐开关）在默认渲染时必须显式输出 `type="button"`，避免组件嵌入 `<form>` 后默认变为提交动作。
3. 严禁依赖浏览器对缺失或非法 `type` 属性值的隐式 `Auto` 状态推断来充当提交按钮。

#### 原因与典型错误后果

根据 WHATWG HTML 标准（4.10.6 The `button` element），`<button>` 的 `type` 属性缺失或取值非法时，其默认状态为 **`Auto`**。当按钮满足以下条件时，浏览器将其视为 **submit button**：

- `type` 处于 `Submit Button` 状态；或
- `type` 处于 `Auto` 状态、`command` 与 `commandfor` 内容属性**两者均未声明**（任一存在即不满足此项）、且父节点不是 `<select>`。

**不能笼统宣称“所有缺失 `type` 的 `<button>` 永远都是 `submit`”**：如果按钮不在表单内且未关联 `form` 属性，激活它不会提交任何表单；如果按钮使用了标准 `command` 与 `commandfor` 中任一属性，或父节点为 `<select>`，其在 `Auto` 状态下也不属于提交按钮；其中仅作为 `<select>` 首个元素子节点时才是 inert（惰性），内容模型也只允许该位置，非首位放置本身违规。

然而在普通业务表单中，一旦开发者在 `<form>` 内忘记为“清空”“取消”“重试”或“筛选切换”按钮写 `type="button"`，这些按钮会落入 `Auto` -> `submit button` 路径，导致以下典型后果：

- 点击“清空条件”或“取消”意外触发表单 `submit` 事件，引发整页刷新、URL 拼接意外查询串或重复提交业务请求；
- 按 WHATWG HTML `4.10.22.2 Implicit submission`，表单的**默认按钮（default button）**是文档树顺序中第一个归属于该表单（`form owner`）的 `submit button`。在支持隐式提交的用户代理中（例如在单行文本类控件聚焦时按 `Enter` 键），若表单存在默认按钮且该按钮具备激活行为、未处于 `disabled` 状态，浏览器会向该默认按钮派发点击事件；默认按钮被禁用时不提交。若表单没有默认按钮，算法会统计该表单中阻止隐式提交的字段（blocking fields）：数量大于一个时不提交，否则从表单自身触发提交。这里不要求恰好存在一个字段，也不要求触发源必须是该字段。阻止字段包括处于 `Text`、`Search`、`URL`、`Telephone`、`Email`、`Password`、`Date`、`Month`、`Week`、`Time`、`Local Date and Time` 与 `Number` 状态的 `<input>`。因此，一旦漏写 `type="button"` 的辅助按钮在文档树中排在主提交按钮之前，它就会错误抢占表单默认按钮位置，导致用户在支持隐式提交的输入框中按 `Enter` 时触发辅助按钮而非主提交动作（不同输入控件与用户代理对隐式提交的支持行为存在差异，不能笼统宣称任意控件按 `Enter` 都会触发提交）。

#### 正例

```html
<form id="rule-search-form" novalidate>
  <label for="rule-query">检索规则</label>
  <input id="rule-query" name="query" type="search" />

  <!-- 主提交动作明确声明 submit -->
  <button type="submit">检索</button>

  <!-- 清空与筛选切换属于非提交动作，必须声明 type="button" -->
  <button type="button" data-action="clear-filters">清空条件</button>
  <button type="button" data-level="强制" aria-pressed="false">强制</button>
</form>
```

#### 反例

```html
<form id="rule-search-form">
  <label for="rule-query">检索规则</label>
  <input id="rule-query" name="query" type="search" />

  <!-- 违规：位于表单内且未设置 command/commandfor，缺失 type 进入 Auto 状态成为提交按钮 -->
  <button data-action="clear-filters">清空条件</button>

  <!-- 违规：非法 type 值同样回退到 Auto 状态，点击时会触发表单提交 -->
  <button type="cancel">取消</button>

  <button type="submit">检索</button>
</form>
```

#### 例外与检查边界

- 独立于任何 `<form>` 之外且未设置 `form` 属性的工具栏按钮，点击不会触发表单提交，但为了防止后续重构将其移入 `<form>` 时引入隐患，仍推荐显式写明 `type="button"`。
- 明确使用 WHATWG HTML `command` 与 `commandfor` 中任一属性的按钮，标准规定其 `Auto` 状态不作为提交按钮，可按该属性组合的原生语义编写（调用目标仍须满足 `commandfor` 等规范要求）；用之前先确认目标引擎已实现这套机制，未实现的引擎上行为不同。
- 父节点为定制 `<select>` 的 `<button>` 在 `Auto` 状态下不判定为提交按钮；仅首个元素子节点为 inert 且符合内容模型，非首位放置属内容模型违规，不能借此例外放行。可定制 select 同样先核对目标引擎支持情况。

- **真实浏览器验证（`browser`）**：`tests/e2e/rule-explorer.real.spec.ts` 在真实 Chromium 中监听表单 `submit` 事件，验证点击和键盘触发 `Rule Explorer` 表单中的等级筛选与清空按钮不会导致意外表单提交。
  将外置的“导出”按钮移到表单前，先看实际 `button.form`，再用回车验证默认动作。若导出并非提交，不应抢占“查询”的默认提交位置。监听 `submit` 时检查 `event.submitter`，不要只看页面是否跳转。

- **静态检查切片（`static`，`partial`）**：JSX 原生 `button` 缺 `type`、或 `type` 字面量非法，由 `eslint.config.mjs` 的 `no-restricted-syntax` 选择器拦截（`command`/`commandfor` 与 spread 放行）；Vue 模板由 `vue/html-button-has-type`、Angular 模板由 `@angular-eslint/template/button-has-type`、Svelte 模板由 `svelte/button-has-type` 查，正反例夹具在 `fixtures/lint/`。
- **人工评审边界（`manual`）**：自定义 Button 组件、纯 HTML 模板、`type={变量}` 的实际值查不到，表单归属关系仍需代码审查核对。

#### 依据与边界

- STANDARD · WHATWG HTML Living Standard — 4.10.6 The button element（2026-12-27）。WHATWG HTML 4.10.6 规定 &lt;button&gt; 的 type 属性缺省值与非法值均进入 Auto 状态；当 type 为 Auto、command 与 commandfor 两者均未设置（任一存在即不满足此项）且父节点不是 &lt;select&gt; 时，该按钮被判定为 submit button；作为 &lt;select&gt; 首个元素子节点时另为 inert（惰性），内容模型也只允许按钮出现在该位置。 标准并未禁止省略 type，也并非所有缺失 type 的 &lt;button&gt; 永远都是提交按钮（例如无表单归属、设置了 command 与 commandfor 中任一项、或父节点为 &lt;select&gt; 时，Auto 状态不判定为 submit button）；在业务表单中显式声明 type 属于防误提交的工程强制规约。
- STANDARD · WHATWG HTML Living Standard — 4.10.22.2 Implicit submission（2026-12-29）。WHATWG HTML 4.10.22.2 定义表单默认提交按钮为文档树顺序中第一个归属于该表单（form owner）的 submit button，并规定了用户代理支持隐式提交时的触发条件、默认按钮禁用边界及无默认按钮时按阻止隐式提交字段数量判断的提交条件。 隐式提交依赖用户代理支持、控件类型及默认按钮可用性，不能绝对宣称在任意表单输入框按 Enter 永远会激活第一个按钮。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。在表单内强制显式声明 type 可消除按钮被移动进 &lt;form&gt; 或通过 form 属性关联后引发的静默提交与页面刷新缺陷。 适用于表单内或通过 form 属性关联到表单的业务按钮，不强制要求脱离表单的纯 commandfor 控件违背其原生语义。

#### 人工评审要点

- 核查 <form> 内部以及通过 form 属性关联到表单的全部 <button> 是否显式声明了 type="submit"、type="button" 或 type="reset"
- 确认“清空”“取消”“关闭”“切换筛选”等非提交动作使用 type="button"，避免按 Enter 或点击时意外提交表单
- 核对动态渲染组件是否可能被复用在父级 <form> 内，若存在该可能则显式声明 type="button"

---

<a id="fe-html-002"></a>

### FE-HTML-002【强制】交互控件优先使用原生语义标签，并给出可编程名称、角色与真实状态

- **English**: Prefer native semantic interactive elements with programmatic names, roles and true states
- **Summary**: Use native &lt;button&gt;, &lt;a href&gt;, and form controls instead of clickable &lt;div&gt;/&lt;span&gt; pseudo-buttons. Give input controls a programmatic name, preferably an associated &lt;label&gt;; keep visible text at the start of the accessible name (Label in Name), name icon-only buttons, add the object in repeated rows, and expose true selected/expanded/invalid states.
- **适用作用域**：宿主：browser；阶段：authoring / ssr / client-runtime；语言：html / typescript / javascript（HTML Living Standard）；浏览器说明：所有现代浏览器（基于 WHATWG HTML 4.10.4 与 W3C WCAG 2.2 基础语义）；场景：页面动作触发、工具栏按钮与链接跳转控件；搜索栏、筛选表单、登录与设置页表单输入控件
- **验证与门禁**：静态检查 + 浏览器测试 + 人工评审（ESLint `no-restricted-syntax`、angular-eslint `@angular-eslint/template/click-events-have-key-events`）（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-HTML-001`、`FE-A11Y-001`、`FE-UX-002`、`FE-HTML-005`、`FE-CMP-003`、`FE-A11Y-006`

#### 正文规定

1. **交互控件优先采用原生语义元素，禁止使用无语义 `<div>`/`<span>` 充当伪按钮或伪链接**：
   - 执行页内状态变更、提交、弹窗开关、筛选切换或复制等**动作**，必须使用原生 `<button>`（并在表单上下文中按 `FE-HTML-001` 显式声明 `type`）；
   - 执行跳转到目标 URL、锚点定位或支持右键“在新标签页打开”的**导航**，必须使用带合法 `href` 的 `<a href="...">`，不得使用 `<a href="#">` 或无 `href` 的 `<a>` 充当按钮；
   - 选择、输入、开关等表单交互优先使用原生 `<input>`、`<select>`、`<textarea>` 及 `<fieldset>`/`<legend>` 组合。
2. **需用户输入的表单控件必须有可编程名称，优先与 `<label>` 建立关联**（`type="hidden"` 不可标注、不要硬加 label；`submit`/`button`/`reset`/`image` 不加 label，名称来自 `value`/`alt`）：
   - 优先使用显式关联（`<label for="field-id">` 搭配同一树中唯一 `id="field-id"`）或隐式包裹（`<label>字段名 <input ... /></label>`）；紧凑场景可用 `aria-labelledby` 指向既有可见文本作为等价名称，但别拿它绕开本可写的 label；
   - 同一组件在页面中多次渲染（例如多行列表表单或微前端/SSR 复数实例）时，必须生成唯一 `id`（如框架 `useId` 或作用域前缀），防止 `for`/`id` 冲突导致点击第二行标签却聚焦第一行输入框；
   - **禁止仅使用 `placeholder` 替代 label 或可编程名称**；纯图标按钮必须提供可编程无障碍名称（如 `aria-label` 或视觉隐藏 `.sr-only` 文本）。

3. **控件要有可编程识别的名称、角色和真实状态**：
   - 优先用可见标签命名。有可见文字标签时，让可访问名称包含这段文字且最好以可见文字开头（WCAG 2.5.3 Label in Name），便于语音操作按所见名称匹配；不要出现按钮写着“下载”、`aria-label` 却是“获取附件”的错位；
   - 重复行可在名称中补充对象（如“下载订单 A17 的发票”），纯图标按钮要有说明用途的名称，装饰图标用 `aria-hidden="true"` 不应重复朗读；
   - 选中、展开、无效等状态按实际控件以原生属性（`checked`、`disabled`、`aria-expanded`、`aria-invalid`、`aria-selected` 等）真实暴露，复合控件的模式细节见 `FE-A11Y-004`、`FE-A11Y-005`、`FE-A11Y-008`；状态不只靠颜色区分与对比度见 `FE-A11Y-006`。

**先检查渲染结果。** `for` 按同一树中首个匹配 `id` 的元素解析。若首个匹配是普通 `div`，后面同名的输入框也不会被关联。列表中每行都写“编辑”会让读者难以判断对象。保留可见动作词，用行标题补足名称，例如“编辑 4 月报表”。多实例输入框要各有唯一的 `id`，不要让第二行的 `label` 指向首行。

#### 原因与典型错误后果

原生 `<button>`、`<a href>` 与 `<label>` 在浏览器引擎和辅助技术中拥有开箱即用的完整交互协议，而手工用 `<div>` 模拟极易遗漏关键行为：

- **键盘用户完全无法操作**：`<div onclick="...">` 默认既不在 `Tab` 焦点序列中，也不响应 `Enter`/`Space` 激活，更不支持 `disabled` 属性阻止激活，直接违反 WCAG 2.2 SC 2.1.1；
- **辅助技术角色与名称缺失**：读屏器与语音控制软件无法把裸 `<div>` 识别为可点击按钮，也无法向视障用户播报无关联 `<label>` 的输入框用途；
- **点击热区退化**：依据 WHATWG HTML 4.10.4，关联 `<label>` 后浏览器可按平台惯例聚焦输入框或切换复选框/单选框；缺少关联时，移动端和精细运动障碍用户被迫精确瞄准微小的勾选框；
- **`placeholder` 不可替代标签**：用户输入首个字符后 `placeholder` 立即消失，导致校对时忘记字段含义，且默认对比度往往不足。

#### 正例

```html
<form id="member-filter-form" novalidate>
  <div class="field-group">
    <label for="member-keyword">成员姓名或邮箱</label>
    <!-- 筛选关键词不是登录字段，关闭自动填充，避免浏览器往里填账号 -->
    <input
      id="member-keyword"
      name="keyword"
      type="search"
      placeholder="例如：zhang@example.com"
      autocomplete="off"
    />
  </div>

  <fieldset>
    <legend>成员状态</legend>
    <label>
      <input type="checkbox" name="onlyActive" value="1" />
      仅显示在职成员
    </label>
  </fieldset>

  <div class="action-bar">
    <!-- 页内操作使用原生 button 并明确声明 type -->
    <button type="submit">应用筛选</button>
    <button type="button" data-action="reset">重置条件</button>
    <button type="button" aria-label="导出当前筛选结果">
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16">
        <path
          d="M8 2v8m0 0L5 7m3 3 3-3M3 13h10"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
        />
      </svg>
    </button>

    <!-- 可见文字在名称开头，重复行补充对象，装饰图标不重复朗读 -->
    <button type="button" aria-label="下载订单 A17 的发票">
      <span aria-hidden="true">↓</span> 下载
    </button>

    <!-- 页面跳转使用带真实 URL 的原生链接 -->
    <a href="/docs/member-roles">查看权限说明</a>
  </div>
</form>
```

#### 反例

```html
<div class="bad-filter-form">
  <!-- 违规一：仅用 placeholder 充当标签，无关联 <label>，输入后语义消失 -->
  <input type="text" placeholder="请输入成员姓名或邮箱" />

  <!-- 违规二：用裸 div/span 绑定点击充当按钮与导航，无法 Tab 聚焦且无按钮/链接语义 -->
  <div class="btn-primary" onclick="submitFilter()">应用筛选</div>
  <span class="btn-link" onclick="location.href='/docs/member-roles'">查看权限说明</span>

  <!-- 违规三：可见文字与可访问名称错位，语音操作按所见名称匹配不到 -->
  <button type="button" aria-label="获取附件">下载</button>

  <!-- 违规四：纯图标按钮未提供无障碍名称，且误用 <a href="#"> 充当重置动作 -->
  <a href="#" onclick="resetFilter(); return false;">
    <svg width="16" height="16" viewBox="0 0 16 16"></svg>
  </a>
</div>
```

#### 例外与检查边界

- 当需求确实需要原生 HTML 尚未覆盖的复合交互控件（如多列 TreeGrid、支持异步检索的自定义 Combobox）时，可在严格遵循 WAI-ARIA APG 键盘与角色规范并补充真实浏览器键盘测试的前提下使用非原生容器。
- 在极紧凑工具栏或表格单元格内，若界面上下文已由表头或紧邻标题清晰标示输入框用途，允许使用 `.sr-only` 视觉隐藏 `<label>` 或 `aria-labelledby` 关联既有可见文本，但仍禁止缺失可编程无障碍名称。

复制两行并交换顺序。点第二行标签只应聚焦该行输入，键盘激活该行动作只改变对应记录。检查可访问名称是否同时交代动作和对象。

- **真实浏览器测试（`browser`）**：`tests/e2e/rule-explorer.real.spec.ts` 在真实 Chromium 中使用 `page.getByLabel('检索规则（中文、英文或规则编号）')` 校验搜索框 `<label>` 关联，并通过自然 `Tab` 键序及 `Space`/`Enter` 激活校验 `Rule Explorer` 样板中原生 `<button>` 的可聚焦与可操作性。
- **静态检查切片（`static`，`partial`）**：`href="#"` / `href=""` 占位、无 `href` 的 `a` 挂 `onClick` 充当按钮，由选择器拦截，正反例夹具在 `fixtures/lint/`。
- **人工评审边界（`manual`）**：带 `role` 的 `div` 伪按钮键盘路径、label 关联查不到（无 `role` 的 `div`/`span` 挂 `onClick` 已由选择器拦截，Angular 模板 click 无键盘事件由 `click-events-have-key-events` 查），且样板 E2E 仅覆盖 `Rule Explorer` 页面；业务项目中的多实例 `id` 唯一性、纯图标按钮命名、复合 ARIA 控件与真实读屏器体验（NVDA / VoiceOver / JAWS，本仓未实测）须由代码评审与专项无障碍测试覆盖。

#### 依据与边界

- STANDARD · WHATWG HTML Living Standard — 4.10.4 The label element（2026-12-27）。WHATWG HTML Living Standard 4.10.4（The label element）定义 &lt;label&gt; 通过 for/id 显式关联或直接包裹表单控件，标签激活的具体效果取决于平台。 HTML 标准允许在无合适原生控件时使用 ARIA 扩展自定义元素语义，但普通点击动作与标准表单输入必须优先采用原生语义元素，不得以裸 &lt;div&gt;/&lt;span&gt; 拼装伪控件替代。
- STANDARD · W3C Web Content Accessibility Guidelines (WCAG) 2.2（2026-12-29）。本条仅引用 W3C WCAG 2.2 的 2.1.1 Keyboard、2.4.7 Focus Visible、4.1.2 Name, Role, Value、2.5.3 Label in Name，以及标签关联对应的 1.3.1 Info and Relationships、3.3.2 Labels or Instructions；登记表 section 中其余准则不构成本条依据。上述准则要求交互功能可完全通过键盘操作并具备可编程判定的名称与角色；为输入控件提供关联 &lt;label&gt; 且采用原生交互标签是满足键盘可用与辅助技术识别的最可靠基础路径。 采用原生语义标签与关联 &lt;label&gt; 是可访问性的必要基础，但不等同于通过完整 WCAG 2.2 或真实读屏器验收；复杂复合控件仍需额外遵循 WAI-ARIA APG 模式并做实测验证。

#### 人工评审要点

- 核查模板与 JSX 中是否存在绑定 click 事件的 <div>、<span> 或 <p> 伪按钮，改为原生 <button type="button|submit"> 或 <a href>
- 核查每个需用户输入的 <input>、<select>、<textarea> 是否有可编程名称、优先关联 <label>（for/id 一一对应且同一树中 id 唯一，或显式包裹），未仅用 placeholder 充当标签；type=hidden 不标注，submit/button/reset/image 不加 label、名称来自 value/alt
- 核查纯图标按钮（如关闭、清除、复制图标）是否提供了可编程无障碍名称（aria-label 或视觉隐藏文本）
- 核查页面跳转与页内动作语义是否清晰分离（带目标 URL 的导航用 <a href>，页内操作用 <button>）
- 核查有可见文字的控件可访问名称是否包含可见文字且以其开头（Label in Name），重复行名称是否补充对象，装饰图标是否 aria-hidden 不重复朗读
- 核查选中、展开、无效等状态是否以原生属性或 ARIA 状态真实暴露，而非只改样式类名

---

<a id="fe-html-003"></a>

### FE-HTML-003【推荐】按内容层次组织标题，让页面可以按结构阅读

- **English**: Use headings to expose the page structure
- **Summary**: Choose heading levels in the context of the host page. Keep the reading order meaningful when panels collapse or sidebars move.
- **适用作用域**：宿主：browser / universal；阶段：authoring / ssr / client-runtime / test；语言：html / javascript / typescript（HTML Living Standard）；场景：多栏详情、嵌套区块和可复用页面片段
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-HTML-002`、`FE-A11Y-001`、`FE-CSS-004`

#### 正文规定

先写一份不看布局也读得懂的目录。业务页用 `main` 标出主体，主标题交代正在处理的对象，同级区域使用同级标题，展开子主题时逐级深入。用 CSS 调整字号，避免按外观选择标题等级。

复用“付款记录”区块时，由页面提供合适的标题元素或级别。窄屏把摘要移到表格前，应一并核查 DOM 顺序与键盘路径。

#### 原因与典型错误后果

每个卡片都自带一级标题，读者就难以从标题列表辨认订单、付款和退款的从属关系。只给一段文本加粗，又会让标题导航跳过整段内容。

#### 正例

```html
<main>
  <h1>订单 A17</h1>
  <section>
    <h2>付款记录</h2>
    <h3>首次付款</h3>
    <p>已到账 200 元</p>
  </section>
  <section>
    <h2>配送地址</h2>
    <p>待确认</p>
  </section>
</main>
```

#### 反例

```html
<main>
  <div class="title">订单 A17</div>
  <h4>付款记录</h4>
  <h1>首次付款</h1>
  <h5>配送地址</h5>
</main>
```

#### 例外与检查边界

纯布局容器无需人为补标题。结束深层小节时可以直接回到上一级或更高层级，例如从三级子节回到下一段二级主题。

只读标题和级别，确认“首次付款”属于“付款记录”。收起付款区再展开，检查“配送地址”仍与付款区平级。

本仓没有自动判断内容从属关系的检查器，需对照文案和无障碍树。

#### 依据与边界

- STANDARD · WHATWG HTML — Headings（2026-12-27）。h1 到 h6 的数字表达标题级别，文档大纲由标题组织。 单一页面主标题是这里的组织建议。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。页面决定子组件标题级别，让内容可以独立重排。 不要求每个布局容器都有标题。

#### 人工评审要点

- 只读标题和级别，确认“首次付款”属于“付款记录”。收起付款区再展开，检查“配送地址”仍与付款区平级。

---

<a id="fe-html-004"></a>

### FE-HTML-004【强制】按图片用途和媒体内容提供等价信息

- **English**: Provide alternatives that preserve the purpose of media
- **Summary**: Describe the action of an image-only link, omit redundant narration for decoration, and expose data and speech in usable alternatives.
- **适用作用域**：宿主：browser / universal；阶段：authoring / ssr / client-runtime / test；语言：html / javascript / typescript（HTML Living Standard）；场景：图标操作、订单图表、商品图片和教学媒体
- **验证与门禁**：静态检查 + 人工评审（ESLint `no-restricted-syntax`、eslint-plugin-vue `vue/no-restricted-syntax`、angular-eslint `@angular-eslint/template/alt-text`）（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-HTML-002`、`FE-A11Y-001`

#### 正文规定

图片承担信息或独立操作时，替代内容必须传达同等信息或操作目的。已有完整可见名称的链接里，纯装饰图片用 `alt=""`。图片是唯一入口时，给出链接目的。图表提供结论和可取得的底层数据，不堆砌所有坐标。alt 写结论、figcaption 写数据就行，别把同一句写两遍，读屏会连着念两遍。

按媒体类型和目标等级提供替代方式。含必要语音的预录同步视频要有同步字幕（1.2.2），包含影响理解的非语音信息；直播同步媒体按 1.2.4（AA）提供实时字幕。仅靠画面传达的步骤补充描述，预录视频画面信息音轨没讲清时按 1.2.5（AA）补音频描述或等价的媒体替代（如含画面步骤的文字版），不能只靠字幕。纯音频提供等价文字。

#### 原因与典型错误后果

下载图标称为“蓝色箭头”无法说明激活后会发生什么。趋势图只写“图片”，即使读者知道此处有图，也无法确认哪个月份发生了异常。

#### 正例

```html
<a href="/report/7"> <img src="/icons/report.svg" alt="" />查看七月报表 </a>
<figure>
  <img src="/charts/q3.svg" alt="七月退款最多，八月起逐月回落" />
  <figcaption>第三季度退款笔数，七月 12 笔，八月 8 笔，九月 3 笔。</figcaption>
</figure>
<video controls src="/training.mp4">
  <track kind="captions" src="/training.zh.vtt" srclang="zh" label="简体中文" default />
</video>
<!-- 文字版含画面步骤，补字幕听不到的视觉信息 -->
<p><a href="/training-transcript">培训视频文字版（含画面步骤）</a></p>
```

#### 反例

```html
<a href="/report/7"><img src="/icons/report.svg" alt="" /></a>
<img src="/charts/q3.svg" alt="q3.svg" />
<!-- 本片含操作讲解，无同步字幕 -->
<video controls src="/training.mp4"></video>
```

#### 例外与检查边界

装饰性插图无需口述。若媒体本身是已有文本的替代且明确标示，按适用成功准则核对具体豁免，不能仅因附近有文案就省略。

关闭图片后定位报表链接，读取各月数据。静音播放并开启字幕，再仅听音轨，确认关键操作与异常提示仍可理解。

本仓不含可播放素材和字幕轨道，示例路径须换成真实资产，检查属性无法证明语义或时序正确。

- **静态检查切片（`static`，`partial`）**：JSX `img` 缺 `alt` 由选择器拦截，Vue 模板由 `vue/no-restricted-syntax` 选择器、Angular 模板由 `@angular-eslint/template/alt-text` 查（`alt=""` 装饰图、`:alt` 与 `v-bind` 展开放行），正反例夹具在 `fixtures/lint/`；`alt` 写得对不对、视频字幕、Svelte 模板 `img` 查不到，仍靠评审。

#### 依据与边界

- OFFICIAL · WAI — Images Tutorial（2026-12-27）。WAI 按信息、装饰、功能和复杂图像说明替代文本的选择。 同一图标在不同上下文中可有不同替代文本。
- OFFICIAL · WAI — Making Audio and Video Media Accessible（2026-12-27）。字幕涵盖理解内容所需的语音和声音，视觉信息也可能需要描述。 指导材料不单独设定项目合规级别。
- STANDARD · W3C Web Content Accessibility Guidelines (WCAG) 2.2（2026-12-29）。本条仅引用 1.1.1 非文本内容与 1.2 时基媒体（按目标等级取 1.2.1、1.2.2、1.2.3、1.2.4、1.2.5 中适用者）；登记表 section 中其余准则不构成本条依据。 需核对预录、直播、纯音频等适用条件和例外。

#### 人工评审要点

- 关闭图片后定位报表链接，读取各月数据。静音播放并开启字幕，再仅听音轨，确认关键操作与异常提示仍可理解。

---

<a id="fe-html-005"></a>

### FE-HTML-005【强制】把行导航与独立操作分开，区分事件传播和默认行为

- **English**: Keep row links separate from actions
- **Summary**: Render adjacent links and buttons. Scope delegated clicks to the intended action and its row in the target list, and cancel only the default behavior you actually replace.
- **适用作用域**：宿主：browser / universal；阶段：authoring / ssr / client-runtime / test；语言：html / javascript / typescript（HTML Living Standard）；场景：带下载、收藏或撤销按钮的可点击行及动态列表事件委托
- **验证与门禁**：静态检查 + 浏览器测试 + 人工评审（ESLint `no-restricted-syntax`）（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-HTML-001`、`FE-HTML-002`、`FE-PERF-003`、`FE-CSS-006`、`FE-A11Y-006`

#### 正文规定

不得在链接中放独立按钮，或在按钮里嵌入其他交互控件。将标题链接和操作按钮并列。委托监听时从实际点击目标向上匹配业务动作，再核对所属行和列表。`aria-pressed` 表达状态，不能用来认定收藏动作。

只有接管浏览器默认动作时才调用 `preventDefault()`，并确认事件可取消且监听器不是被动的。`stopPropagation()` 不会取消导航，也不会阻止同一轮中同一节点余下的监听器。

#### 原因与典型错误后果

把整行包成链接再嵌入“收藏”按钮，事件处理即使恰好符合鼠标预期，内容模型仍不成立。若只检查 `event.target.dataset`，点击按钮文字和内部图标还可能得到不同结果。

#### 正例

本例只处理 `#reports` 直接子行里的收藏按钮，按钮外面包一层容器也没关系。点击文字或图标都能找到按钮，回车与空格由原生按钮生成 `click`。焦点轮廓由浏览器绘制；“已收藏”状态文本带 `aria-hidden="true"`，显现后也只给眼睛看，不进入按钮的可访问名称，名称前后不变，状态靠 `aria-pressed` 表达。

```html
<ul id="reports">
  <li>
    <a href="/report/7">七月报表</a>
    <button type="button" data-action="favorite" aria-pressed="false">
      <span aria-hidden="true">★</span>
      <span>收藏</span>七月报表
      <span aria-hidden="true" data-status hidden>已收藏</span>
    </button>
  </li>
</ul>
<script>
  const reports = document.getElementById('reports');
  reports.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    const action = event.target.closest('button[data-action="favorite"]');
    const row = action?.closest('li');
    if (!row || row.parentElement !== reports) return; // 只认 #reports 的直接子行
    const pressed = action.getAttribute('aria-pressed') !== 'true';
    action.setAttribute('aria-pressed', String(pressed));
    action.querySelector('[data-status]').hidden = !pressed;
  });
</script>
```

#### 反例

只用 `button[aria-pressed]` 会误收本行其他切换按钮。只判断 `action.closest('ul')` 也会越过内层 `ol`，把内层动作算到外层。下面的链接还直接嵌入了按钮。

```html
<a href="/report/7">
  七月报表
  <button type="button" onclick="event.stopPropagation()">收藏</button>
</a>
<script>
  // 违规委托一：只按 aria-pressed 匹配，会误收同行其他切换按钮
  reports.addEventListener('click', (event) => {
    const action = event.target.closest('button[aria-pressed]');
    // 违规委托二：只看 closest('ul')，内层 ol 里的动作也会算到外层
    if (action?.closest('ul') !== reports) return;
  });
</script>
```

#### 例外与检查边界

链接可以包含非交互的图文。涉及 Shadow DOM 时，事件可能重新定向，应通过组件明确发出的事件或适当的事件路径核对归属。

`tests/e2e/business-examples.spec.ts` 在 Chromium 中点击文字、图标并分别按回车和空格，核对每次只切换一次、名称不变、状态可见且 URL 不变。内层 `ul`、`ol` 和同一行的其他动作可以正常冒泡，外层不处理。回车打开标题链接只导航一次。收藏仅在本地切换，服务端写入与跨组件事件需另验。

- **静态检查切片（`static`，`partial`）**：JSX 里 `a`/`button` 内嵌 `button`/`a`/`input`/`select`/`textarea` 由选择器拦截，正反例夹具在 `fixtures/lint/`；事件传播与默认行为那半、跨组件嵌套查不到，仍靠浏览器测试与评审。

#### 依据与边界

- STANDARD · WHATWG HTML — The a element（2026-12-27）。a 的内容模型限制交互后代、嵌套 a 和指定 tabindex 的后代。 不能用事件拦截修复不合法的内容模型。
- STANDARD · WHATWG HTML Living Standard — 4.10.6 The button element（2026-12-27）。button 的内容模型也排除交互后代和指定 tabindex 的后代。 链接和按钮可以作为同级元素。
- STANDARD · WHATWG DOM — Events（2026-12-27）。stopPropagation 影响传播，preventDefault 在可取消且非被动监听时设置取消标志。 事件取消不等于停止其他监听器。
- OFFICIAL · W3C WAI-ARIA Authoring Practices Guide (APG) — Button Pattern（2026-12-27）。切换按钮保持标签稳定，用 aria-pressed 表达状态，支持回车和空格激活。 本例让原生按钮产生 click。收藏动作和列表层级由业务结构确定。

#### 人工评审要点

- 检查动作标识和所属行。点击文字、图标或用键盘激活时，只有目标按钮切换一次，焦点离开后仍能辨认状态。

---

<a id="fe-html-006"></a>

### FE-HTML-006【推荐】让鼠标、回车和外部提交按钮共用表单入口

- **English**: Route submission through the form
- **Summary**: Use a shared submit handler and preserve the submitter and native validation when submitting from another control.
- **适用作用域**：宿主：browser / universal；阶段：authoring / ssr / client-runtime / test；语言：html / javascript / typescript（HTML Living Standard）；场景：含多个提交动作、外置页脚或快捷提交的编辑表单
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-HTML-001`、`FE-UX-002`、`FE-API-002`

#### 正文规定

把提交逻辑放在表单 `submit` 入口。能直接关联时优先使用原生提交按钮，放在表单外则指定 `form`。脚本确需代为提交时，优先使用 `requestSubmit(submitButton)` 保留校验、提交事件与按钮语义。传了参数，它就必须是归属本表单的提交按钮：不是提交按钮抛 `TypeError`，归属别的表单抛 `NotFoundError`。

同一表单有多个动作时核对 `event.submitter` 及其可能为空的情形。若手动组装请求，检查按钮的名称和值是否按契约送出。先决定是否接管导航，再开始异步工作。

#### 原因与典型错误后果

只在按钮 `click` 上校验，会遗漏绕过该按钮的提交路径。直接调用 `form.submit()` 又会跳过表单的 `submit` 监听器，连其中的防重逻辑也一起跳过。

#### 正例

```html
<form id="lookup" action="/reports">
  <label for="ref">报表编号</label>
  <input id="ref" name="ref" required />
  <button type="submit" name="action" value="lookup">查询</button>
  <!-- 草稿动作单独跳过校验，正式提交不受影响 -->
  <button type="submit" name="action" value="draft" formnovalidate>存草稿</button>
</form>
<!-- 表单外的提交按钮用 form 关联，仍走同一个 submit 入口 -->
<button type="submit" name="action" value="lookup" form="lookup">查询</button>
<script>
  document.getElementById('lookup').addEventListener('submit', (event) => {
    // 多个动作靠 submitter 区分；隐式提交时它可能是默认按钮，也可能为空
    const action = event.submitter?.value ?? 'lookup';
    // 手动组装请求时把 submitter 传给 FormData，按钮的 name/value 才会带上；
    // 不支持该参数的旧引擎要手动 body.append(submitter.name, submitter.value)
    const body = new FormData(event.currentTarget, event.submitter ?? undefined);
    void action;
    void body; // 此处接管导航或放行原生提交，二选一
  });
</script>
```

#### 反例

```html
<form id="lookup" action="/reports">
  <label for="ref">报表编号</label>
  <input id="ref" name="ref" required />
  <button type="button" onclick="this.form.submit()">查询</button>
</form>
```

#### 例外与检查边界

保存不完整草稿时可以跳过校验，做法是只给草稿按钮加 `formnovalidate`。别用 `form.submit()` 绕：它连 `submit` 监听和里面的防重逻辑一起跳过。将例外限定在草稿动作，核对默认按钮顺序，确保正式提交仍受完整约束。

空值单击应被原生校验拦下。填入 A17 后分别单击、在支持隐式提交的浏览器按回车和调用带按钮的 requestSubmit，每次只发出一次含正确动作的请求。

已有非提交按钮测试不覆盖此处的多入口提交，需要在业务页核验。

#### 依据与边界

- STANDARD · WHATWG HTML — Form submission methods（2026-12-27）。requestSubmit 可携带关联提交按钮，submit() 直接提交会跳过交互校验及 submit 事件。 novalidate 与 formnovalidate 仍影响校验。
- STANDARD · WHATWG HTML Living Standard — 4.10.22.2 Implicit submission（2026-12-29）。默认按钮按归属和树序确定，隐式提交还取决于用户代理与控件。 不能假定所有回车都会提交。

#### 人工评审要点

- 空值单击应被原生校验拦下。填入 A17 后分别单击、在支持隐式提交的浏览器按回车和调用带按钮的 requestSubmit，每次只发出一次含正确动作的请求。

---

## 第 03 章 CSS、现代布局、响应式设计与样式工程

<a id="fe-css-001"></a>

### FE-CSS-001【强制】避免无意义的重复普通属性声明

- **English**: Disallow meaningless duplicate ordinary property declarations in CSS blocks
- **Summary**: Avoid redundant duplicate CSS properties within the same declaration block while explicitly permitting consecutive different-value browser fallbacks enforced via Stylelint 18.
- **适用作用域**：宿主：browser；阶段：authoring / build；语言：css（CSS Cascading and Inheritance Level 5）；浏览器说明：现代浏览器；必要降级回退允许使用连续不同值声明；场景：普通 CSS 声明块编写与样式重构；渐进增强下的浏览器属性回退声明
- **验证与门禁**：静态检查 + 人工评审（Stylelint `declaration-block-no-duplicate-properties`）（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-A11Y-001`、`FE-CSS-007`

#### 正文规定

1. 在同一个普通 CSS 声明块内，**禁止出现相同值的重复属性声明**，也**禁止出现被其他属性隔开的非连续重复属性声明**。
2. 当确有必要为旧浏览器提供渐进增强回退（如不支持 `100dvh` 时回退到 `100vh`、不支持 `color-mix()` 时回退到普通色值）时，回退声明与目标声明**必须紧邻书写且取值不同**，并保持回退值在前、现代语法在后。注意 `color: red; color: var(--x)` 不是这种回退：`--x` 无效时后一条在计算期变 `unset`，不会退回 `red`，回退值要写进 `var(--x, red)`。
3. 本仓在 Stylelint 18 中通过 `declaration-block-no-duplicate-properties` 并配置 `ignore: ['consecutive-duplicates-with-different-values']` 执行自动化检查。

#### 原因与典型错误后果

CSS 级联规范（CSS Cascading and Inheritance Level 5）允许同一声明块出现同名属性，并按源码先后顺序与解析有效性决定最终生效值；因此重复声明并不是 CSS 语法错误。但在真实前端工程中，无意义的重复声明通常源于合并冲突残留、复制粘贴失误或长样式块修改遗漏，会造成：

- 开发者修改块顶部属性却被块底部遗留声明静默覆盖，排障成本成倍放大；
- 相同属性重复书写增加样式体积与阅读噪音；
- 将回退声明分散在声明块不同位置，后续维护者误删其中一条或颠倒前后顺序导致降级失效。

#### 正例

```css
/* 无重复声明，职责清晰 */
.rule-card {
  display: grid;
  gap: 0.5rem;
  padding: 0.875rem 1rem;
  border: 1px solid #d0d7de;
}

/* 合规回退：连续紧邻且值不同，旧引擎忽略 dvh 并保留 vh */
.rule-viewport-shell {
  min-height: 100vh;
  min-height: 100dvh;
  color: #1f2328;
}
```

#### 反例

```css
/* 反例一：相同值的重复属性声明 */
.rule-badge-same {
  padding: 0.25rem 0.5rem;
  padding: 0.25rem 0.5rem;
  font-weight: 600;
}

/* 反例二：非连续重复属性声明，后写声明静默覆盖前写声明 */
.rule-panel-nonconsecutive {
  padding: 1rem;
  border: 1px solid #d0d7de;
  padding: 1.5rem;
}
```

#### 例外与检查边界

- 紧邻书写的不同值浏览器降级回退（如旧单位/新单位、静态色值/现代颜色函数）属于明确允许的例外。厂商前缀与标准属性是两个不同属性，本就不算重复，不靠本条例外放行；`var()` 回退同理不靠前后两条，回退值写进 `var(--x, red)`。
- CSS 自定义属性（`--token-name`）与普通属性同属声明块语法，若在局部通过连续不同值做降级或主题覆盖需在评审中确认意图；使用 Sass/Less 等预处理器时，条件编译或混入（mixin）展开后可能产生静态源码不可见的重复属性，需结合编译产物检查与人工评审。
- `@supports` 或媒体查询分块中的同名属性位于不同声明块内，不受本条单块重复检查限制。

保留连续声明后，再检查目标浏览器实际采用的计算值。两条声明都能解析时，后写值通常获胜。若自定义属性替换后才导致值无效，不能指望浏览器重新选回前一条声明。

- **静态检查（`static`）**：`stylelint.config.mjs` 在 Stylelint 18.2.0 上启用 `declaration-block-no-duplicate-properties`（`ignore: ['consecutive-duplicates-with-different-values']`），并由 `scripts/verify-fixtures.mjs` 通过 Stylelint Node API 核验合规样板（含连续回退）、同值重复反例与非连续重复反例。
- **覆盖边界与人工评审（`manual`）**：Stylelint 无法判断作者连续书写两个不同值（例如 `font-size: 14px; font-size: 16px;`）是有意兼容回退还是重构遗留错误；同时预处理器变量展开结果不在源码级 CSS 检查覆盖范围内，仍需人工代码审查确认。

#### 依据与边界

- STANDARD · W3C CSS Cascading and Inheritance Level 5（2026-12-27）。W3C CSS Cascading and Inheritance Level 5 定义了同一声明块内优先级相同时后写的有效声明按源码顺序覆盖前写声明，以及浏览器忽略无法解析声明而保留前序有效声明的渐进增强机制。 CSS 标准本身并不禁止重复属性声明；禁止无意义重复属于工程可维护性规则，不能把工具约束误述为 CSS 语法错误。
- STANDARD · W3C CSS Custom Properties for Cascading Variables Module Level 1（2026-12-27）。自定义属性替换后，声明可能在计算值阶段才变为无效。 这与解析时丢弃不支持的声明不同。
- TOOL · Stylelint — declaration-block-no-duplicate-properties（2026-12-27）。Stylelint 18 的 declaration-block-no-duplicate-properties 规则配合 ignore: ['consecutive-duplicates-with-different-values'] 选项，可阻断同值重复与非连续重复，同时放行相邻不同值的回退声明。 静态工具无法判断连续不同值声明是否真为有效浏览器回退，也无法完整评估预处理器变量或嵌套展开后的最终重复情况。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。禁止同值重复与非连续重复、回退声明紧邻且异值，为凌霄版工程约定。 CSS 标准允许重复声明，本条是可维护性约束，不是语法要求。

#### 人工评审要点

- 确认放行的连续不同值声明确实对应真实浏览器降级或新旧单位回退，而非复制粘贴遗留的废弃值
- 核对自定义属性（--*）或预处理器（Sass/Less）变量展开后是否产生隐蔽覆盖
- 核对简写属性覆盖长写属性的风险（由正式规则 FE-CSS-002 与 Stylelint declaration-block-no-shorthand-property-overrides 协同检查）

---

<a id="fe-css-002"></a>

### FE-CSS-002【强制】禁止简写属性覆盖同块长写属性

- **English**: Disallow shorthand properties overriding longhand properties in the same block
- **Summary**: Prevent CSS shorthand declarations from silently resetting earlier longhand declarations in the same block. Responsive reflow at 320 CSS pixels is governed by FE-A11Y-003.
- **适用作用域**：宿主：browser；阶段：authoring / build / client-runtime；语言：css（CSS Cascading and Inheritance Level 5）；浏览器说明：所有现代浏览器；场景：普通 CSS 声明块简写与长写属性顺序编排
- **验证与门禁**：静态检查 + 人工评审（Stylelint `declaration-block-no-shorthand-property-overrides`）（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-CSS-001`、`FE-A11Y-003`、`FE-CSS-004`、`FE-CSS-007`

#### 正文规定

320px 响应式重排见主条 `FE-A11Y-003`，本条只管声明块内的简写覆盖。

1. **禁止同块简写覆盖长写**：在同一个 CSS 声明块中，**严禁在长写属性之后书写涵盖该长写的简写属性**（例如先写 `padding-left` / `background-color` / `border-top-width`，后写 `padding` / `background` / `border`）。如需统一设定基准值并微调单项，**必须将简写属性写在前面、长写属性写在后面**。

#### 原因与典型错误后果

根据 W3C CSS Cascading and Inheritance Level 5，简写属性并不是“仅更新提到的那一项”，而是会一次性展开其包含的**全部长写子属性**，把未列出的子属性重置为规范初始值：

- 开发者先写 `background-color: #f6f8fa;`，随后追加 `background: url('/grid.svg') no-repeat;`，后写的 `background` 简写会把 `background-color` 静默重置为 `transparent`；
- 先写 `padding-left: 1.5rem;` 再写 `padding: 0.75rem;`，左侧留白直接失效，且因为不是语法错误，排障极耗时间。

#### 正例

```css
/* 合规：简写属性在前初始化基准，长写属性在后精准微调，无静默覆盖 */
.rule-detail-card {
  padding: 1rem;
  padding-inline-start: 1.25rem;
  background: #ffffff;
  background-clip: padding-box;
  border: 1px solid #d0d7de;
  border-top-width: 3px;
}
```

#### 反例

```css
/* 违规：后写 padding 与 background 简写，静默覆盖前面的 padding-left 与 background-color */
.rule-detail-card-bad {
  padding-left: 1.5rem;
  padding: 1rem;
  background-color: #f6f8fa;
  background: url('/pattern.svg') no-repeat;
}
```

#### 例外与检查边界

- 简写在前、长写在后的声明顺序（例如先 `margin: 0;` 后 `margin-block-end: 1rem;`）符合层叠预期，完全合法。

- **静态检查（`static`）**：本仓在 `stylelint.config.mjs` 启用 `declaration-block-no-shorthand-property-overrides: true`，并通过 `fixtures/lint/` 正反例夹具与 `scripts/verify-fixtures.mjs` 生产样式路径探针持续验证。
- **人工评审边界（`manual`）**：静态规则仅能拦截同一声明块内的简写覆盖，跨选择器、跨媒体查询的层叠冲突仍须由人工评审补充核验。

#### 依据与边界

- STANDARD · W3C CSS Cascading and Inheritance Level 5（2026-12-27）。W3C CSS Cascading and Inheritance Level 5 规定：简写属性（shorthand）会展开并重置其涵盖的全部长写子属性（未显式给出的子属性恢复初始值），同块中后写且优先级相同的简写会按源码顺序覆盖此前声明的相关长写。 CSS 语法层面并不禁止在长写之后书写简写属性；禁止同块简写覆盖前序长写属于工程防误覆盖规范，不得把该约定误述为 CSS 语法错误。
- TOOL · Stylelint — declaration-block-no-shorthand-property-overrides（2026-12-27）。Stylelint 18.2.0 的 declaration-block-no-shorthand-property-overrides 规则可在普通声明块中识别后写简写（如 padding、margin、background、border）覆盖同块前写长写（如 padding-left、background-color）的问题。 该工具规则仅检查同一声明块内的直接覆盖，无法检测跨选择器、跨媒体查询或经预处理器动态混入后的级联覆盖。

#### 人工评审要点

- 核查同一声明块内是否存在先写长写属性（如 padding-left、background-color、border-top）再写对应简写属性（padding、background、border）的静默覆盖

---

<a id="fe-css-003"></a>

### FE-CSS-003【推荐】使用语义化 CSS 自定义属性与受控样式作用域

- **English**: Use semantic CSS custom properties and controlled style scoping
- **Summary**: Express theme and design tokens via semantic CSS custom properties (--\*) and scope component selectors so styles do not leak globally. Cascade layers and specificity are governed by FE-CSS-008.
- **适用作用域**：宿主：browser；阶段：authoring / build / client-runtime；语言：css（CSS Custom Properties Level 1）；浏览器说明：所有现代浏览器（支持 CSS Custom Properties）；场景：设计令牌、浅暗主题与高对比度样式切换；组件库样式隔离与可维护 CSS 架构
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-CSS-001`、`FE-CSS-002`、`FE-CMP-002`、`FE-CSS-005`、`FE-CSS-006`、`FE-CSS-008`

#### 正文规定

1. **采用语义化 CSS 自定义属性（`--*`）管理设计令牌**：
   - 将颜色、表面层级、文字对比色、边框、间距、圆角、阴影与焦点环等可复用视觉属性定义为语义化自定义属性（例如 `--color-surface`、`--color-text-primary`、`--color-border-subtle`、`--color-focus-ring`、`--space-md`）；
   - 推荐区分**基础色板变量**（如 `--palette-slate-900`）与**语义令牌变量**（如 `--color-text-primary: var(--palette-slate-900)`），组件样式只消费语义令牌，使暗色模式、高对比度或品牌换肤只需覆写根节点或容器子树上的语义令牌。
2. **使用受控样式作用域隔离组件样式**：
   - 组件样式应通过明确机制隔离作用域（如 CSS Modules、框架 SFC `<style scoped>`、统一组件类名前缀），避免在局部业务样式中无约束地改写全局裸元素（如 `button {}`、`a {}`、`ul {}`）影响其他模块。
   - 级联层与特异度治理见 `FE-CSS-008`：`@layer` 只排定层叠顺序，不缩小选择器匹配范围，不能代替作用域隔离。

**复用前核对语义和状态。** 危险按钮和校验错误可能恰好同色。先复用组件已有的危险操作变体，避免用错误文本颜色给它上色。缺少变体时在组件边界补齐默认、悬停、禁用和焦点表现，再检查暗色主题。

#### 原因与典型错误后果

- **作用域泄漏污染全局**：在局部业务样式中无约束改写全局裸元素（如 `button {}`），会让其他模块的按钮、链接一起变形，排查时还找不到来源；
- **硬编码色值阻碍主题演进**：在几十个样式文件中散落 `#1f2328`、`#ffffff` 而未通过 W3C CSS Custom Properties（`--*`）抽离语义令牌，引入暗色模式或强制高对比度适配时不得不逐文件排查替换，极易遗漏对比度缺陷。

#### 正例

```css
/* 1. 令牌分层：基础色板与语义令牌解耦，暗色主题仅覆写语义层 */
:root {
  --palette-neutral-0: #ffffff;
  --palette-neutral-100: #f6f8fa;
  --palette-neutral-900: #1f2328;
  --palette-blue-600: #0969da;

  --color-surface: var(--palette-neutral-0);
  --color-surface-muted: var(--palette-neutral-100);
  --color-text-primary: var(--palette-neutral-900);
  --color-focus-ring: var(--palette-blue-600);
  --space-md: 1rem;
  --radius-md: 0.5rem;
}

@media (prefers-color-scheme: dark) {
  :root {
    /* 暗色也先建基础色板，语义令牌只做映射，别直接写死 hex */
    --palette-neutral-950: #0d1117;
    --palette-neutral-900-dark: #161b22;
    --palette-neutral-100-dark: #e6edf3;
    --palette-blue-400: #58a6ff;

    --color-surface: var(--palette-neutral-950);
    --color-surface-muted: var(--palette-neutral-900-dark);
    --color-text-primary: var(--palette-neutral-100-dark);
    --color-focus-ring: var(--palette-blue-400);
  }
}

/* 2. 受控类选择器 + 消费语义令牌 */
.rule-card {
  padding: var(--space-md, 1rem);
  border-radius: var(--radius-md, 0.5rem);
  background-color: var(--color-surface);
  color: var(--color-text-primary);
}

.rule-card--selected {
  background-color: var(--color-surface-muted);
}

/* 卡片本身是链接时才给焦点样式；普通容器别加 tabindex 凑焦点 */
a.rule-card:focus-visible {
  outline: 2px solid var(--color-focus-ring);
  outline-offset: 2px;
}
```

#### 反例

```css
/* 违规一：组件样式硬编码散落色值，暗色主题只能逐文件排查替换 */
.rule-card {
  background-color: #ffffff;
  color: #1f2328;
  border: 1px solid #d0d7de;
}

/* 违规二：局部业务样式直接覆盖全局裸标签，污染无关页面组件 */
button {
  padding: 12px;
  border-radius: 4px;
}
```

#### 例外与检查边界

- `.prose` 基础排版区的选择器例外见 `FE-CSS-008`，本条不重复登记；这里只管令牌和作用域。
- 全局基础样式（重置、排版基线）可放在明确命名的全局层统一维护，不算作用域泄漏；业务组件样式不得借此改写裸元素。

将按钮放在普通页面与弹窗中分别切换主题。只在一页用高优先级选择器覆盖颜色，另一处焦点环与背景重合，说明复用遗漏了状态。圆角大小本身不构成可访问性结论。

- **仅人工评审（`manual-only`）**：通用 linter 无法判断令牌命名是否具备真实语义分层、作用域边界是否清晰，须人工评审。
- **验证建议**：在代码评审中重点核查新增样式文件的作用域边界、自定义属性引用一致性，并在不同主题/高对比度模式下实测组件样式表现。

#### 依据与边界

- STANDARD · W3C CSS Custom Properties for Cascading Variables Module Level 1（2026-12-27）。W3C CSS Custom Properties for Cascading Variables Module Level 1 定义了自定义属性（--\*）的级联继承语义与 var(--token, fallback) 动态替换机制，使设计变量可在运行期按 DOM 子树或媒体查询切换而无须重写组件样式规则。 规范本身仅定义自定义属性的声明、继承与 var() 替换（含计算期无效回退行为），并不规定令牌分层命名法或组件样式隔离方案。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。凌霄版推荐采用“基础色板 -&gt; 语义令牌”两层自定义属性，结合 CSS Modules / SFC scoped / 显式前缀限定选择器作用域；级联层与特异度治理见 FE-CSS-008。 本条为【推荐】级样式架构规范，具体作用域实现（CSS Modules、Scoped CSS、BEM 前缀）由项目技术栈按需选用，不强绑单一工具。

#### 人工评审要点

- 核查组件样式是否消费语义化自定义属性（如 --color-surface、--color-focus-ring）而非在各处硬编码散落色值或仅用物理色名（--blue-500）耦合暗色主题
- 核查组件样式是否具备清晰的作用域隔离（CSS Modules、SFC scoped、组件前缀类），未向全局元素选择器（如 div、span、button）随意注入破坏性样式

---

<a id="fe-css-004"></a>

### FE-CSS-004【推荐】按内容选择 Flex 或 Grid，先验证最长的那一行

- **English**: Choose layout from content constraints
- **Summary**: Wrap independent controls with Flexbox and align shared tracks with Grid. Preserve distinguishing text when translations or identifiers grow.
- **适用作用域**：宿主：browser / universal；阶段：authoring / client-runtime / test；语言：css（Flexbox 1 / Grid 2）；浏览器说明：示例使用 CSS min() 与逻辑尺寸属性，须核对目标浏览器；场景：工具栏、可变字段列、长译文和无空格标识符
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-CSS-002`、`FE-HTML-003`、`FE-A11Y-003`

#### 正文规定

一组可独立换行的操作优先考虑 Flex。需要各行共用列宽时，考虑 Grid。用内容开始挤压的宽度决定何时换行或减少列数，确认放进窄抽屉后仍能使用。

让可伸缩子项在必要时收缩，并为连续文本提供断行机会。文件扩展名、金额单位或订单尾号决定用户选择时，保留区别。摘要需要省略时，提供可经键盘与触控到达的完整内容，不能只靠悬停。

#### 原因与典型错误后果

桌面两列各占 50% 再加间距，合计就可能超出容器。两个文件前 30 个字相同，单行末尾截断会让用户在删除前无法辨认版本。

#### 正例

```css
.attachments {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr));
  gap: 1rem;
}
.attachment,
.attachment__name {
  min-inline-size: 0;
  overflow-wrap: anywhere;
}
.attachment__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.attachment__actions > button {
  max-inline-size: 100%;
  white-space: normal;
  overflow-wrap: anywhere;
}
```

#### 反例

```css
.attachments {
  display: grid;
  grid-template-columns: 50% 50%;
  gap: 1rem;
  overflow: hidden;
}
.attachment__name {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
} /* 缺少查看完整名称的途径 */
```

#### 例外与检查边界

上下顺排的简单文档可以直接使用普通流。需要二维关系的数据表按 FE-A11Y-003 保留局部滚动，避免强行折行破坏对应关系。

并列两个只有尾号不同的文件，换成两倍长度的按钮译文。从宽屏连续缩到 320 CSS 像素，确认能分辨并打开正确文件。

本仓样板的宽度断言不能证明其他页面信息完整，需要人工检查。

#### 依据与边界

- STANDARD · W3C CSS Flexible Box Layout Level 1（2026-12-27）。Flex 可换行，主轴自动最小尺寸在特定条件下受内容限制。 单个子项能否缩小还取决于其最小尺寸和溢出属性。
- STANDARD · W3C CSS Grid Layout Level 2（2026-12-27）。Grid 支持二维轨道和自动重复，放置位置不改变默认阅读顺序。 选择何种布局与何时换列是工程判断。

#### 人工评审要点

- 并列两个只有尾号不同的文件，换成两倍长度的按钮译文。从宽屏连续缩到 320 CSS 像素，确认能分辨并打开正确文件。

---

<a id="fe-css-005"></a>

### FE-CSS-005【推荐】先找浮层的层叠上下文和裁剪祖先

- **English**: Diagnose stacking contexts before raising z-index
- **Summary**: Compare sibling stacking contexts and clipping ancestors. Choose an overlay host that preserves both visibility and focus ownership.
- **适用作用域**：宿主：browser / universal；阶段：authoring / client-runtime / test；语言：css（CSS positioning / stacking contexts）；场景：在滚动表格、吸顶导航和模态框中放置浮层
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-CSS-003`、`FE-CSS-008`、`FE-A11Y-001`、`FE-HTML-005`

#### 正文规定

浮层被遮挡时，沿 DOM 向上找创建层叠上下文的祖先，在最近共同层级比较先后。再检查滚动与裁剪祖先、实际包含块和浮层坐标。单独调大后代 `z-index` 解决不了祖先层级落后或裁剪。

常规浮层可挂到同一视图内、裁剪区外的宿主。模态内的选择器仍要留在可交互和可聚焦的范围内：挂到 `body` 下会被模态的 inert 挡住。进浏览器顶层有两条路，语义不一样：`popover`（`showPopover()`）是非模态的，Esc 和点外部轻关闭；`dialog.showModal()` 是模态的，外部 inert、焦点困在里面。选哪条先想清楚要不要模态，再核对打开顺序、关闭行为和焦点恢复。

#### 原因与典型错误后果

表格正文和工具栏分别处于第 1 和第 2 层。正文菜单即使设为 9999 也随正文一起绘制。把模态框内的菜单随意移到 `body` 下，又可能落到模态框背后。

#### 正例

```css
/* DOM：.report > .report__toolbar + .report__body + .report__overlay，三个兄弟节点。
   浮层与工具栏位于滚动区之外。坐标按触发点算好后写入 top/left（或用锚点定位），
   下面的 inset 只是示意层级关系，不是贴在左上角交付。 */
.report__body {
  position: relative;
  z-index: 1;
  overflow: auto;
}
.report__toolbar {
  position: relative;
  z-index: 2;
}
.report__overlay {
  position: absolute;
  z-index: 3;
  inset: 0 auto auto 0;
}
.report {
  position: relative;
}
```

#### 反例

```css
.report__body {
  position: relative;
  z-index: 1;
  overflow: hidden;
}
.report__toolbar {
  position: relative;
  z-index: 2;
}
.report__body .menu {
  position: absolute;
  z-index: 9999;
}
```

#### 例外与检查边界

仅在局部叠放的标记可留在原容器。需要随滚动内容裁剪的标注，应明确跟随目标滚动和消失的条件。

在首行和末行打开浮层，滚动并缩放。浮层应重新对准目标或按设计关闭。检查可见项能否点击，关闭后焦点是否回到调用点。

示例仅展示绘制关系。锚点定位、碰撞避让和键盘行为需要实际页面验证。

#### 依据与边界

- STANDARD · W3C CSS 2.1 — Visual formatting model（2026-12-27）。父层绘制时将子层叠上下文视作整体。 不能通过比较任意两个后代的 z-index 推断全局先后。该登记指向 CSS2 visuren 的绘制顺序，不覆盖现代层叠上下文的触发条件。
- STANDARD · W3C CSS Positioned Layout Module Level 3（2026-12-27）。CSS Positioned Layout §2.2：z-index 为 auto 时 fixed/sticky 仍形成层叠上下文、relative/absolute 不形成，根元素恒形成。 该节不列 transform/filter/isolation 等属性的触发条件（在各自模块定义），本条不宣称已有完整触发清单；核对具体属性时查其所属模块。
- STANDARD · W3C CSS Positioned Layout Level 4（2026-12-27）。浏览器顶层的元素脱离普通祖先的裁剪与绘制限制。 普通挂载节点不会自动变成浏览器顶层。

#### 人工评审要点

- 在首行和末行打开浮层，滚动并缩放。浮层应重新对准目标或按设计关闭。检查可见项能否点击，关闭后焦点是否回到调用点。

---

<a id="fe-css-006"></a>

### FE-CSS-006【推荐】让交互状态在换肤、触控和减少动效时仍可辨认

- **English**: Keep controls legible across themes and input methods
- **Summary**: Make focus, pressed and disabled states distinct. Add motion only as an enhancement and verify state changes without animation events.
- **适用作用域**：宿主：browser / universal；阶段：authoring / client-runtime / test；语言：css（Media Queries 5 / CSS custom properties）；场景：主题切换、可切换按钮、触摸屏和键盘导航
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-CSS-003`、`FE-CSS-008`、`FE-A11Y-001`、`FE-A11Y-003`、`FE-A11Y-009`

#### 正文规定

为默认、悬停、键盘焦点、按下和禁用状态分别检查文字、边界和反馈。切换按钮的选中态用语义属性驱动，同时提供形状或文字变化。用控件本身的行为约束禁用，不能只降低透明度。

主题支持“跟随系统”时，仅在该模式读取系统偏好。动效可在 `no-preference` 下增强，关闭动画仍应能完成状态转换和焦点交接。强制颜色模式（`forced-colors`）下再核一遍边框和焦点轮廓，别只靠背景色区分状态，那个模式下背景色会被系统色接管。

#### 原因与典型错误后果

只在 `:hover` 下出现的操作在触屏上难以发现。若依赖 `transitionend` 才移除遮罩，禁用动画后就可能留下看不见的拦截层。

#### 正例

```css
.toggle {
  color: var(--color-text-primary, #1f2328);
  background: var(--color-surface, #ffffff);
  /* 预置与选中态同宽边框，切换只改样式/颜色，避免布局位移 */
  border: 4px solid transparent;
}
.toggle:enabled:hover {
  text-decoration: underline;
}
.toggle:focus-visible {
  outline: 2px solid var(--color-focus-ring, #0969da);
  outline-offset: 3px;
}
.toggle[aria-pressed='true'] {
  border-style: double;
  border-width: 4px;
}
.toggle:disabled {
  /* 禁用态同时给文字与背景区别，不只改边框样式或透明度 */
  color: var(--color-text-disabled, #6e7781);
  background: var(--color-surface-disabled, #eaeef2);
  border-style: dashed;
  cursor: not-allowed;
}
/* 禁用且已选中：选中边框不能被禁用态盖掉 */
.toggle:disabled[aria-pressed='true'] {
  border-style: double;
}
@media (prefers-reduced-motion: no-preference) {
  .toggle {
    transition: background-color 120ms ease-out;
  }
}
```

#### 反例

```css
.toggle {
  opacity: 0;
  transition: all 1s;
}
.row:hover .toggle {
  opacity: 1;
}
.toggle:focus {
  outline: none;
}
.toggle.is-disabled {
  opacity: 0.5;
}
```

#### 例外与检查边界

没有交互的文本无需模拟悬停状态。必须观察运动轨迹的专业视图可保留必要动效，提供暂停或分步查看方式。

在深浅主题下先核对按钮同时获得焦点和选中状态的样子，再禁用，核对焦点去向和选中边框是否还在。关闭动画后仅用键盘重做流程，核对焦点与真实动作次数。

本仓没有业务主题状态矩阵的自动截图或读屏验证，需评审实际控件。

#### 依据与边界

- STANDARD · W3C Media Queries Level 5（2026-12-27）。媒体特性可以查询偏好的配色和减少动态效果的要求。 偏好查询不自动完成主题设计。
- STANDARD · W3C Web Content Accessibility Guidelines (WCAG) 2.2（2026-12-29）。本条仅引用 1.4.1（不只靠颜色表达信息）与 2.4.7（可见焦点），非文本对比另按 1.4.11 核对；登记表 section 中其余准则不构成本条依据。 这些要求不限定品牌颜色和动画时长。

#### 人工评审要点

- 在深浅主题下先核对按钮同时获得焦点和选中状态的样子，再禁用，核对焦点去向和选中边框是否还在。关闭动画后仅用键盘重做流程，核对焦点与真实动作次数。

---

<a id="fe-css-007"></a>

### FE-CSS-007【参考】移动端按视口变化与安全区域布置底部操作

- **English**: Allow for viewport changes and safe areas
- **Summary**: Use viewport units and safe insets as enhancements. Preserve a scroll path to the final field and action while the keyboard is open.
- **适用作用域**：宿主：browser / universal；阶段：authoring / client-runtime / test；语言：css（CSS Values 4 / Environment Variables 1）；浏览器说明：动态单位和 env() 按目标环境渐进启用；场景：全屏表单、粘性页脚和沉浸式移动页面
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-CSS-001`、`FE-CSS-004`、`FE-A11Y-003`

#### 正文规定

普通表单优先保留文档滚动。短页需要撑满视口时可以用最小高度，内容增长后让页面自然延长。贴边操作区考虑安全区域，已有宿主处理时避免重复留白。用 `env(safe-area-inset-*)` 有个前提：viewport meta 必须带 `viewport-fit=cover`，不带的话 iOS Safari 里 inset 恒为 0，留白写了也白写；带上 cover 之后内容会铺到刘海和手势区下面，其余三边（横屏的左右、顶部）也要一并处理。

`svh` 对应较小视口，`dvh` 随动态界面变化。需要稳定排版时评估前者，需要跟随工具栏时评估后者。两者都不能单独证明软键盘出现后的可用性。

#### 原因与典型错误后果

固定 `100vh` 后禁用外层滚动，地址栏、横屏或多行校验错误都可能把末尾输入框和提交按钮推到不可达区域。

#### 正例

```css
/* 前提：<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
   不带 viewport-fit=cover 时 iOS 上 safe-area inset 恒为 0。
   宿主已重置 body margin 时下面才成立；没重置先处理 margin，别靠 100dvh 硬撑出滚动条。 */
.editor {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  min-height: 100dvh;
}
.editor__actions {
  margin-top: auto;
  padding: 1rem;
  padding-bottom: calc(1rem + env(safe-area-inset-bottom, 0px));
  /* 横屏时左右也要让开安全区域 */
  padding-inline: calc(1rem + env(safe-area-inset-left, 0px))
    calc(1rem + env(safe-area-inset-right, 0px));
}
```

#### 反例

```css
.editor {
  height: 100vh;
  overflow: hidden;
}
.editor__actions {
  position: fixed;
  bottom: 0;
}
```

#### 例外与检查边界

内嵌面板通常应服从父容器尺寸。固定工作区可独立滚动，前提是输入、错误提示与主要操作均能到达。

在横竖屏分别聚焦最后一项，呼出键盘并触发两行错误，再收起工具栏。确认能看到错误、改值并提交，且底部没有重复留白。

桌面模拟窄屏不能替代实机软键盘、刘海和系统手势区域验证，本仓未覆盖这些设备。

#### 依据与边界

- STANDARD · W3C CSS Values and Units Level 4（2026-12-27）。动态视口尺寸会考虑浏览器界面变化，覆盖内容的键盘未必影响视口单位。 dvh 不保证当前输入框不被软键盘遮挡。
- STANDARD · W3C CSS Environment Variables Level 1（2026-12-27）。安全区域变量描述视口边缘到安全矩形的距离。 边距可能为零，不代表键盘高度。

#### 人工评审要点

- 在横竖屏分别聚焦最后一项，呼出键盘并触发两行错误，再收起工具栏。确认能看到错误、改值并提交，且底部没有重复留白。

---

<a id="fe-css-008"></a>

### FE-CSS-008【推荐】用级联层管理层叠顺序，避免滥用 !important 与深层选择器

- **English**: Order the cascade with cascade layers; avoid !important abuse and deeply nested selectors
- **Summary**: Order cascade layers separately from selector scoping, and avoid escalating specificity with !important or fragile deeply nested selectors.
- **适用作用域**：宿主：browser；阶段：authoring / build / client-runtime；语言：css（CSS Cascade Level 5）；浏览器说明：所有现代浏览器（采用 @layer 时核对目标浏览器基线）；场景：组件库样式隔离、级联优先级治理与可维护 CSS 架构
- **验证与门禁**：静态检查 + 人工评审（Stylelint `declaration-no-important`、Stylelint `selector-max-compound-selectors`、Stylelint `selector-max-id`）（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-CSS-003`、`FE-CSS-001`、`FE-CSS-002`、`FE-CSS-005`、`FE-A11Y-009`

#### 正文规定

1. **用级联层排定层叠顺序**：
   - `@layer` 排定级联优先级，不会缩小选择器的匹配范围。例如在 `@layer orders` 中写 `button { ... }` 仍会命中订单区外的按钮。把层名当作命名空间会污染其他页面；选择器作用域隔离见 `FE-CSS-003`。
2. **避免滥用 `!important` 与高耦合深层选择器**：
   - 不要靠添加 `!important` 掩盖自家样式表内部的选择器权重冲突；遇到样式覆盖失败时，应优先降低选择器特异度或理顺层叠顺序（而非不断加高权重）；
   - 选择器优先用扁平语义类名（常规复合层级不超过 3 层），**避免使用 `#id` 选择器编写外观样式**，也避免书写依赖具体 DOM 嵌套路径的长链路选择器（如 `.page .sidebar div > ul li a span`）。

#### 原因与典型错误后果

依照 W3C CSS Cascading and Inheritance Level 5，层叠裁决中 `!important` 与高特异度选择器会破坏“源码后写覆盖前写”的直觉预期：

- **`!important` 军备竞赛**：一处为了图省事加入 `!important`，后续普通声明即使提高特异度也可能无法覆盖它。重要声明在级联层之间优先级反转，不能简单靠把覆盖规则移到最后一层解决；
- **深层 DOM 耦合脆断**：形如 `#app .panel > div > ul > li > button` 的选择器将样式死死绑定在某一代 HTML 结构上，一旦为了无障碍或布局微调增删一层包裹 `<div>`，样式即刻大面积失效。

#### 正例

```css
/* 级联层排定顺序，扁平类选择器低特异度易于覆写 */
@layer base, components, utilities;

@layer components {
  .rule-card {
    padding: var(--space-md, 1rem);
    border-radius: var(--radius-md, 0.5rem);
    background-color: var(--color-surface);
    color: var(--color-text-primary);
  }

  .rule-card--selected {
    background-color: var(--color-surface-muted);
  }
}
```

#### 反例

```css
/* 违规一：使用 #id 与 7 个复合选择器、6 层组合关系构成的 DOM 链式选择器，特异度极高且严重耦合 HTML 结构 */
#rule-explorer-root .layout-body > aside > ul > li > button span {
  color: #1f2328 !important;
  background-color: #ffffff !important;
}

/* 违规二：直接覆盖全局裸标签并滥用 !important，污染无关页面组件 */
button {
  padding: 12px !important;
  border-radius: 4px !important;
}
```

#### 例外与检查边界

- 无障碍兜底样式（如 `@media (prefers-reduced-motion: reduce)` 关闭非必要长动画、`.sr-only` 类）以及标准状态隐藏工具类（如 `[hidden]:not([hidden="until-found" i]) { display: none !important; }`）允许审慎使用 `!important` 并配简短意图注释。选择器里排除 `until-found` 不能省：它靠 UA 的 `content-visibility: hidden` 让页内查找还能找到内容，作者层一条 `display: none !important` 会把这个能力打掉。
- 无法修改源码的第三方遗留 UI 库若直接输出了内联 `style` 属性，允许在独立命名的第三方覆写文件内局部使用 `!important` 并在注释中标明目标包与版本。
- 基础排版文章区域（如渲染 Markdown 正文的 `.prose` 容器）允许在受控父级类下限定后代排版标签（如 `.prose h3`、`.prose pre`），但不应写多层链式深嵌套——正文标签没法逐个加类，这是给它的口子，不是放开深层选择器。
- 若使用 `@layer` 组织全局层叠顺序，需先按项目浏览器兼容基线确认目标引擎支持情况，避免在老旧受支持浏览器中丢失整段样式。

- **静态检查切片（`static`，`partial`，`warning`）**：Stylelint `declaration-no-important`、`selector-max-compound-selectors`（上限 3）、`selector-max-id`（禁 `#id`）以 `warning` 提醒，正反例夹具在 `fixtures/lint/`；warning 不拦 CI，合法豁免（如 `[hidden]` 兜底）须带理由 `stylelint-disable` 登记，覆盖是否合理仍靠评审判断。
- **验证建议**：在代码评审中重点核查新增 `!important` 的豁免理由与选择器层级，并在不同主题/高对比度模式下实测组件样式表现。

#### 依据与边界

- STANDARD · W3C CSS Cascading and Inheritance Level 5（2026-12-27）。W3C CSS Cascading and Inheritance Level 5 定义了来源、!important、级联层（@layer）、选择器特异度与源码顺序的层叠裁决顺序，说明 !important 会反转正常层叠优先级、高特异度选择器会锁定覆盖成本。 规范说明了层叠裁决机制本身，并未禁止书写高特异度选择器或 !important；限制两者滥用属于凌霄版工程治理推荐规范。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。凌霄版推荐通过 @layer 管理级联优先级，并将选择器保持扁平低特异度，以消除“!important 军备竞赛”与 DOM 耦合脆弱性。 本条为【推荐】级样式架构规范；语义令牌与作用域隔离见 FE-CSS-003。

#### 人工评审要点

- 核查新增的 !important 是否属于无障碍兜底、工具状态类或第三方内联覆盖的明确豁免并附带注释，杜绝通过 !important 解决自家选择器权重冲突
- 核查选择器是否保持扁平（常规不超过 3 层复合嵌套、避免用 #id 选择器写样式），不与具体深层 DOM 标签结构强绑定
- 核查 @layer 顺序是否与预期层叠一致，未把层名当作选择器命名空间

---
