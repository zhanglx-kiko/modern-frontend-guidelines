<!-- AUTO-GENERATED FILE: 由 scripts/generate.mjs 从 handbook/ 唯一事实源确定性生成，请勿直接手工修改。 -->

# 01-03 通用编程、语义 HTML 与现代 CSS

> 本切片由《现代前端开发手册（凌霄版）v0.1.0》唯一事实源自动生成，可完全离线使用。本文件共收录 **7** 条正式规则。返回索引请见 [SKILL.md](../SKILL.md) 或速查表 [11-gate-dictionary.md](11-gate-dictionary.md)。

| 规则 ID | 等级 | 章节 | 标题 | 检查与覆盖 |
| :--- | :--- | :--- | :--- | :--- |
| `FE-GEN-001` | 【强制】 | 01 | 正确区分空值合并（??）与逻辑或（\|\|）避免误覆盖合法假值 | 人工评审 |
| `FE-GEN-002` | 【推荐】 | 01 | 保持语义化命名、收敛魔法常量与分支嵌套，注释说明意图与边界 | 人工评审 |
| `FE-HTML-001` | 【强制】 | 02 | 普通业务表单中的按钮必须明确声明操作类型 | 浏览器测试 + 人工评审 |
| `FE-HTML-002` | 【强制】 | 02 | 交互控件优先使用原生语义标签，表单输入必须关联明确 label | 浏览器测试 + 人工评审 |
| `FE-CSS-001` | 【强制】 | 03 | 避免无意义的重复普通属性声明 | 静态检查 + 人工评审（Stylelint `declaration-block-no-duplicate-properties`） |
| `FE-CSS-002` | 【强制】 | 03 | 禁止简写属性覆盖同块长写属性，并保障 320px 响应式重排 | 静态检查 + 浏览器测试 + 人工评审（Stylelint `declaration-block-no-shorthand-property-overrides`） |
| `FE-CSS-003` | 【推荐】 | 03 | 使用语义化 CSS 自定义属性与受控作用域，禁止滥用 !important 与深层选择器 | 人工评审 |

## 第 01 章 通用编程规约

### FE-GEN-001【强制】正确区分空值合并（??）与逻辑或（||）避免误覆盖合法假值

- **English**: Distinguish nullish coalescing (??) from logical OR (||) to avoid overwriting valid falsy values
- **Summary**: Use nullish coalescing (??) when falling back only on null or undefined so valid 0, false, or empty strings are preserved, while retaining || for intentional boolean or falsy fallbacks rather than banning || mechanically.
- **适用作用域**：宿主：browser / node / worker / universal；阶段：authoring / ssr / client-runtime / test；语言：javascript / typescript（ES2020+ / TypeScript 6.0）；场景：配置项、数值阈值与分页偏移默认值回退；布尔功能开关与允许空字符串的可选字段读取
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-JS-002`、`FE-TS-002`

#### 正文规定

1. 当逻辑意图是“仅在值为 `null` 或 `undefined` 时采用默认值”，**必须使用空值合并运算符 `??`（或空值赋值 `??=`）**，不得使用逻辑或 `||`，确保合法的 `0`、`false` 与空字符串 `""` 不会被静默覆盖。
2. 当逻辑意图是布尔条件短路，或业务明确要求将空字符串 `""`、数字 `0` 等假值一并回退时，**允许且应当使用 `||` 或显式条件判断**；**严禁机械禁止 `||`，严禁盲目将布尔表达式或有意过滤空串的 `||` 批量替换为 `??`**。
3. 需要对外部或解析得到的数值提供默认值时，须注意 `??` **不会**拦截 `NaN`；若输入可能产生 `NaN`，必须通过 `Number.isFinite(value)` 等显式数值校验后再回退。
4. `??` 与 `||`、`&&` 出现在同一表达式时，必须使用括号明确分组（符合 ECMA-262 语法约束并提升可读性）。

**先写清空值的含义。** 导出份数允许为 `0` 时，`count ?? 1` 保留禁用导出的选择。昵称若禁止空白，应先校验 `trim()` 的结果。把两个字段都写成 `value || fallback` 会悄悄改变请求，全部换成 `??` 又会让空白昵称通过。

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

export function normalizeSearchOptions(
  input: SearchOptions,
  isAdmin: boolean,
  hasAuditPermission: boolean
): NormalizedSearchOptions {
  // 合规一：仅缺失时回退，保留合法的 0、false 与空字符串 ""
  const rawPage = input.pageIndex ?? 0;
  const pageIndex = Number.isFinite(rawPage) && rawPage >= 0 ? rawPage : 0;

  const rawDebounce = input.debounceMs ?? 200;
  const debounceMs = Number.isFinite(rawDebounce) && rawDebounce >= 0 ? rawDebounce : 200;

  const enableHighlight = input.enableHighlight ?? true;
  const emptyPlaceholder = input.emptyPlaceholder ?? '暂无结果';

  // 合规二：明确要求过滤空白字符串回退默认标题时，保留 || 语义清晰
  const trimmedTitle = (input.displayTitle ?? '').trim();
  const displayTitle = trimmedTitle || '默认检索视图';

  // 合规三：布尔权限短路必须继续使用 ||，不强行改为 ??
  const canInspectMetrics = isAdmin || hasAuditPermission;
  if (!canInspectMetrics && debounceMs === 0) {
    return {
      pageIndex,
      debounceMs: 100,
      enableHighlight,
      emptyPlaceholder,
      displayTitle
    };
  }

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

- **仅人工评审（`manual-only`）**：本条当前未在仓库中配置自动化静态检查器或夹具；即使未来引入类似 `@typescript-eslint/prefer-nullish-coalescing` 的规则，也无法在没有业务语义的情况下准确区分“有意过滤空串”与“误覆盖合法空串”。
- **测试建议**：对接收配置对象、分页参数、开关布尔值与可清空文本的公共工具函数，应在单元测试中显式断言 `0`、`false`、`""`、`null`、`undefined` 与 `NaN` 的行为。

#### 人工评审要点

- 核对数值（如 0 页码、0 延迟、0 折扣）、布尔开关（false）与允许清空的文本字段是否误用 || 导致被默认值覆盖
- 核对使用 ?? 兜底经 parseInt/Number 解析后的数值时，是否先用 Number.isFinite() 处理了 NaN（?? 不会对 NaN 回退）
- 确认评审中未机械禁止 ||，布尔条件组合与明确要求空串回退的文案逻辑保持清晰表达
- 确认 ?? 与 || / && 组合使用时已用括号明确求值优先级

---

### FE-GEN-002【推荐】保持语义化命名、收敛魔法常量与分支嵌套，注释说明意图与边界

- **English**: Maintain semantic naming, named constants, shallow branching, and intent-focused comments
- **Summary**: Use domain-clear names, extract unexplained magic constants, flatten deep conditional nesting with guard clauses, and write comments explaining intent, invariants, and boundaries rather than restating code syntax.
- **适用作用域**：宿主：browser / node / worker / universal；阶段：authoring / test；语言：javascript / typescript / html / css；场景：业务逻辑编排、状态转换与公共工具模块编写；团队长期维护与 AI 智能体协同生成代码评审
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-GEN-001`、`FE-ARCH-001`

#### 正文规定

1. **语义化命名**：
   - 标识符应直接反映业务概念、行为意图与必要计量单位：布尔变量与谓词优先采用 `is*`、`has*`、`can*`、`should*` 等肯定表达（避免双重否定如 `!isNotDisabled`）；函数名使用动词短语表达主动作；带时间、体积或数量单位的变量与常量附带单位后缀（如 `timeoutMs`、`maxPayloadBytes`）。
   - 避免在非局部微型作用域中使用晦涩缩写或无信息量占位名（如 `info2`、`flag`、`tempObj`、`handleClick2`）。
2. **收敛魔法常量**：
   - 对承载业务规则、协议约束、防抖/超时阈值或跨处复用的原始数字与字符串字面量，提取为具名常量（集中定义于模块顶部或领域常量模块），使修改点唯一且意图自明。
3. **控制分支嵌套与函数职责**：
   - 在前置校验、权限拦截与边界退化场景优先使用**卫语句（早返回 / `continue`）**，将核心主流程保持在低缩进层级（常规业务函数建议不超过 3 层有效分支嵌套）；当单个分支混合多个不相关职责时提取具名纯辅助函数。
4. **注释说明意图、不变量与边界，而非复述代码**：
   - 优先通过清晰的命名与结构实现自解释；当代码包含非显而易见的平台差异、并发时序不变量、安全边界、性能权衡或特意保留的兼容行为时，使用简短注释说明**为什么（Why）**以及**前提/边界**。
   - 重构逻辑时必须同步更新或删除失效注释，严禁保留与实现相矛盾的注释。
5. **来源效力界定**：本条借鉴了 Google TypeScript Style Guide（标注为 `INDUSTRY` 业界工程参考）的命名与注释原则，并结合凌霄版 `LX` 工程实践整理为【推荐】条款；该参考并非 ECMAScript 或 TypeScript 语言标准。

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

  if (candidate.sizeBytes <= 0 || candidate.sizeBytes > MAX_ATTACHMENT_BYTES) {
    return { ok: false, reason: '文件大小须大于 0 且不超过 5 MB' };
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

#### 人工评审要点

- 核对布尔值、函数与领域类型命名是否直接表达业务含义与单位，避免无意义缩写（如 data2、flag、tmp）
- 核对重复出现或承载业务/协议阈值的字面量（超时毫秒数、字节上限、状态码）是否已收敛为带单位后缀的具名常量
- 核对存在多层嵌套 if/else 的函数是否可通过卫语句（早返回）或拆分子函数降低认知负担
- 核对注释是否说明“为什么这样做”与关键边界条件，而非机械翻译代码语法或残留已过时的注释

---

## 第 02 章 HTML、语义化与 DOM

### FE-HTML-001【强制】普通业务表单中的按钮必须明确声明操作类型

- **English**: Explicitly declare the type attribute on buttons inside ordinary business forms
- **Summary**: Always declare an explicit type ("submit", "button", or "reset") on every &lt;button&gt; associated with an ordinary business form so non-submit actions never trigger unintended submission under HTML Auto state rules.
- **适用作用域**：宿主：browser；阶段：authoring / ssr / client-runtime；语言：html / typescript / javascript（HTML Living Standard）；浏览器说明：所有现代浏览器（基于 WHATWG HTML 4.10.6 标准行为）；场景：普通业务表单提交与重置；表单内清空、取消、筛选切换与展开等非提交操作
- **验证与门禁**：浏览器测试 + 人工评审（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-A11Y-001`、`FE-UX-001`

#### 正文规定

1. 位于 `<form>` 元素内部，或通过 `form="<form-id>"` 属性与表单建立归属关系的 `<button>`，**必须显式声明合法的 `type` 属性**：
   - 执行表单提交的主动作按钮声明 `type="submit"`；
   - 执行清空条件、取消操作、切换筛选、折叠面板、重试请求等非提交动作的按钮声明 `type="button"`；
   - 仅当业务明确需要浏览器原生表单重置语义时，才声明 `type="reset"`（并评估误触风险）。
2. 会被复用到表单容器内部的可复用 UI 按钮组件（如筛选标签、清除图标按钮、密码显隐开关）在默认渲染时必须显式输出 `type="button"`，避免组件嵌入 `<form>` 后默认变为提交动作。
3. 严禁依赖浏览器对缺失或非法 `type` 属性值的隐式 `Auto` 状态推断来充当提交按钮。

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
- 明确使用 WHATWG HTML `command` / `commandfor` 属性调用目标弹窗或弹层的按钮，标准规定其 `Auto` 状态不作为提交按钮，可按该属性组合的原生语义编写。
- 作为定制 `<select>` 首个元素子节点的 `<button>` 受标准特殊规则约束，不适用本条普通表单提交约束。

- **真实浏览器验证（`browser`）**：`tests/e2e/rule-explorer.real.spec.ts` 在真实 Chromium 中监听表单 `submit` 事件，验证点击和键盘触发 `Rule Explorer` 表单中的等级筛选与清空按钮不会导致意外表单提交。
- **人工评审（`manual`）**：本阶段未引入独立 HTML/模板静态检查器，业务工程中除样板外的其他表单、JSX/模板组件需通过代码审查核对 `type` 属性及 `form` 归属关系。

#### 人工评审要点

- 核查 <form> 内部以及通过 form 属性关联到表单的全部 <button> 是否显式声明了 type="submit"、type="button" 或 type="reset"
- 确认“清空”“取消”“关闭”“切换筛选”等非提交动作使用 type="button"，避免按 Enter 或点击时意外提交表单
- 核对动态渲染组件是否可能被复用在父级 <form> 内，若存在该可能则显式声明 type="button"

---

### FE-HTML-002【强制】交互控件优先使用原生语义标签，表单输入必须关联明确 label

- **English**: Prefer native semantic interactive elements and associate every form control with an explicit label
- **Summary**: Use native &lt;button&gt;, &lt;a href&gt;, and form controls instead of clickable &lt;div&gt;/&lt;span&gt; pseudo-buttons, and programmatically associate every form input with a clear &lt;label&gt; rather than relying on placeholder alone.
- **适用作用域**：宿主：browser；阶段：authoring / ssr / client-runtime；语言：html / typescript / javascript（HTML Living Standard）；浏览器说明：所有现代浏览器（基于 WHATWG HTML 4.10.4 与 W3C WCAG 2.2 基础语义）；场景：页面动作触发、工具栏按钮与链接跳转控件；搜索栏、筛选表单、登录与设置页表单输入控件
- **验证与门禁**：浏览器测试 + 人工评审（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-HTML-001`、`FE-A11Y-001`、`FE-UX-002`

#### 正文规定

1. **交互控件优先采用原生语义元素，禁止使用无语义 `<div>`/`<span>` 充当伪按钮或伪链接**：
   - 执行页内状态变更、提交、弹窗开关、筛选切换或复制等**动作**，必须使用原生 `<button>`（并在表单上下文中按 `FE-HTML-001` 显式声明 `type`）；
   - 执行跳转到目标 URL、锚点定位或支持右键“在新标签页打开”的**导航**，必须使用带合法 `href` 的 `<a href="...">`，不得使用 `<a href="#">` 或无 `href` 的 `<a>` 充当按钮；
   - 选择、输入、开关等表单交互优先使用原生 `<input>`、`<select>`、`<textarea>` 及 `<fieldset>`/`<legend>` 组合。
2. **表单输入控件必须与 `<label>` 建立可编程关联**：
   - 优先使用显式关联（`<label for="field-id">` 搭配同页面唯一 `id="field-id"`）或隐式包裹（`<label>字段名 <input ... /></label>`）；
   - 同一组件在页面中多次渲染（例如多行列表表单或微前端/SSR 复数实例）时，必须生成唯一 `id`（如框架 `useId` 或作用域前缀），防止 `for`/`id` 冲突导致点击第二行标签却聚焦第一行输入框；
   - **禁止仅使用 `placeholder` 替代 `<label>`**；纯图标按钮必须提供可编程无障碍名称（如 `aria-label` 或视觉隐藏 `.sr-only` 文本）。

**同一行结构重复出现时。** 列表中每行都写“编辑”会让读者难以判断对象。保留可见动作词，用行标题补足名称，例如“编辑 4 月报表”。多实例输入框要各有唯一的 `id`，不要让第二行的 `label` 指向首行。

#### 正例

```html
<form id="member-filter-form" novalidate>
  <div class="field-group">
    <label for="member-keyword">成员姓名或邮箱</label>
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
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16"></svg>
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

  <!-- 违规三：纯图标按钮未提供无障碍名称，且误用 <a href="#"> 充当重置动作 -->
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
- **人工评审边界（`manual`）**：本仓未启用独立 HTML/模板静态插件，且样板 E2E 仅覆盖 `Rule Explorer` 页面；业务项目中的多实例 `id` 唯一性、纯图标按钮命名、复合 ARIA 控件与真实读屏器体验（NVDA / VoiceOver / JAWS，本仓未实测）须由代码评审与专项无障碍测试覆盖。

#### 人工评审要点

- 核查模板与 JSX 中是否存在绑定 click 事件的 <div>、<span> 或 <p> 伪按钮，改为原生 <button type="button|submit"> 或 <a href>
- 核查每个 <input>、<select>、<textarea> 是否具有明确关联的 <label>（for/id 一一对应且同页 id 唯一，或显式包裹），未仅用 placeholder 充当标签
- 核查纯图标按钮（如关闭、清除、复制图标）是否提供了可编程无障碍名称（aria-label 或视觉隐藏文本）
- 核查页面跳转与页内动作语义是否清晰分离（带目标 URL 的导航用 <a href>，页内操作用 <button>）

---

## 第 03 章 CSS、现代布局、响应式设计与样式工程

### FE-CSS-001【强制】避免无意义的重复普通属性声明

- **English**: Disallow meaningless duplicate ordinary property declarations in CSS blocks
- **Summary**: Avoid redundant duplicate CSS properties within the same declaration block while explicitly permitting consecutive different-value browser fallbacks enforced via Stylelint 18.
- **适用作用域**：宿主：browser；阶段：authoring / build；语言：css（CSS Cascading and Inheritance Level 5）；浏览器说明：现代浏览器；必要降级回退允许使用连续不同值声明；场景：普通 CSS 声明块编写与样式重构；渐进增强下的浏览器属性回退声明
- **验证与门禁**：静态检查 + 人工评审（Stylelint `declaration-block-no-duplicate-properties`）（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-A11Y-001`

#### 正文规定

1. 在同一个普通 CSS 声明块内，**禁止出现相同值的重复属性声明**，也**禁止出现被其他属性隔开的非连续重复属性声明**。
2. 当确有必要为旧浏览器提供渐进增强回退（如 `100vh` 回退到 `100dvh`、普通色值回退到 `color-mix()`）时，回退声明与目标声明**必须紧邻书写且取值不同**，并保持回退值在前、现代语法在后。
3. 本仓在 Stylelint 18 中通过 `declaration-block-no-duplicate-properties` 并配置 `ignore: ['consecutive-duplicates-with-different-values']` 执行自动化检查。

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

- 紧邻书写的不同值浏览器降级回退（如旧单位/新单位、静态色值/现代颜色函数）属于明确允许的例外。
- CSS 自定义属性（`--token-name`）与普通属性同属声明块语法，若在局部通过连续不同值做降级或主题覆盖需在评审中确认意图；使用 Sass/Less 等预处理器时，条件编译或混入（mixin）展开后可能产生静态源码不可见的重复属性，需结合编译产物检查与人工评审。
- `@supports` 或媒体查询分块中的同名属性位于不同声明块内，不受本条单块重复检查限制。

- **静态检查（`static`）**：`stylelint.config.mjs` 在 Stylelint 18.2.0 上启用 `declaration-block-no-duplicate-properties`（`ignore: ['consecutive-duplicates-with-different-values']`），并由 `scripts/verify-fixtures.mjs` 通过 Stylelint Node API 核验合规样板（含连续回退）、同值重复反例与非连续重复反例。
- **覆盖边界与人工评审（`manual`）**：Stylelint 无法判断作者连续书写两个不同值（例如 `font-size: 14px; font-size: 16px;`）是有意兼容回退还是重构遗留错误；同时预处理器变量展开结果不在源码级 CSS 检查覆盖范围内，仍需人工代码审查确认。

#### 人工评审要点

- 确认放行的连续不同值声明确实对应真实浏览器降级或新旧单位回退，而非复制粘贴遗留的废弃值
- 核对自定义属性（--*）或预处理器（Sass/Less）变量展开后是否产生隐蔽覆盖
- 核对简写属性覆盖长写属性的风险（由正式规则 FE-CSS-002 与 Stylelint declaration-block-no-shorthand-property-overrides 协同检查）

---

### FE-CSS-002【强制】禁止简写属性覆盖同块长写属性，并保障 320px 响应式重排

- **English**: Disallow shorthand properties overriding longhand properties in the same block and ensure 320px responsive reflow
- **Summary**: Prevent CSS shorthand declarations from silently resetting earlier longhand declarations in the same block, and design fluid Flex/Grid layouts with overflow guards that reflow cleanly at 320 CSS pixels without horizontal page scrolling.
- **适用作用域**：宿主：browser；阶段：authoring / build / client-runtime；语言：css（CSS Cascading and Inheritance Level 5）；浏览器说明：所有现代浏览器（支持 Flexbox / CSS Grid 及 320 CSS 像素窄屏重排）；场景：普通 CSS 声明块简写与长写属性顺序编排；移动端窄屏、400% 缩放与含长标识/代码块的响应式布局重排
- **验证与门禁**：静态检查 + 浏览器测试 + 人工评审（Stylelint `declaration-block-no-shorthand-property-overrides`）（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-CSS-001`、`FE-A11Y-003`

#### 正文规定

1. **禁止同块简写覆盖长写**：在同一个 CSS 声明块中，**严禁在长写属性之后书写涵盖该长写的简写属性**（例如先写 `padding-left` / `background-color` / `border-top-width`，后写 `padding` / `background` / `border`）。如需统一设定基准值并微调单项，**必须将简写属性写在前面、长写属性写在后面**。
2. **现代流式布局与 320px 响应式重排**：
   - 顶层与内容区布局优先使用 CSS Grid、Flexbox、百分比、`minmax(0, 1fr)`、`min(100%, ...)` 与流式断行（`flex-wrap: wrap`），禁止在页面主体或常规卡片容器上硬编码超出 `320px` 的固定像素宽度或无保护的 `min-width`；
   - 包含长文本、连续无空格标识（如长 URL、规则 ID）或 `<pre>` 代码块的 Flex/Grid 子项必须设置 `min-width: 0`（防止默认 `min-width: auto` 拒绝收缩），并配合 `overflow-wrap: anywhere` 或局部 `overflow-x: auto; max-width: 100%;` 控制溢出；
   - 纵向滚动页面在 `320px` CSS 宽度下（等同 `1280px` 视口放大 `400%`）不得产生整页级横向滚动条（`document.documentElement.scrollWidth <= window.innerWidth`），核心操作按钮与文本内容不得被裁切或推离视口。

**窄屏下先找出谁撑宽了页面。** 用最长文件名、长译文和失败重试区替换短样例。网格子项需要时允许 `min-inline-size: 0`，连续文本可用 `overflow-wrap: anywhere`。保留表格行列对应所需的局部横向滚动，筛选、分页和错误恢复仍要在可用宽度内折行。

#### 正例

```css
/* 合规一：简写属性在前初始化基准，长写属性在后精准微调，无静默覆盖 */
.rule-detail-card {
  padding: 1rem;
  padding-inline-start: 1.25rem;
  background: #ffffff;
  background-clip: padding-box;
  border: 1px solid #d0d7de;
  border-top-width: 3px;
}

/* 合规二：桌面双栏 + 窄屏单栏重排，且通过 min-width: 0 与局部滚动守卫 320px 视口 */
.explorer-layout {
  display: grid;
  grid-template-columns: minmax(0, 22rem) minmax(0, 1fr);
  gap: 1rem;
  max-width: 100%;
}

.explorer-main {
  min-width: 0;
  overflow-wrap: anywhere;
}

.explorer-code-block {
  max-width: 100%;
  overflow-x: auto;
}

@media (max-width: 48rem) {
  .explorer-layout {
    grid-template-columns: minmax(0, 1fr);
  }
}
```

#### 反例

```css
/* 违规一：后写 padding 与 background 简写，静默覆盖前面的 padding-left 与 background-color */
.rule-detail-card-bad {
  padding-left: 1.5rem;
  padding: 1rem;
  background-color: #f6f8fa;
  background: url('/pattern.svg') no-repeat;
}

/* 违规二：固定双列像素宽度、缺失 min-width: 0 且代码块未限宽，在 320px 视口触发整页横向溢出 */
.explorer-layout-bad {
  display: grid;
  grid-template-columns: 320px 640px;
  width: 980px;
}

.explorer-code-block-bad {
  white-space: pre;
}
```

#### 例外与检查边界

- 简写在前、长写在后的声明顺序（例如先 `margin: 0;` 后 `margin-block-end: 1rem;`）符合层叠预期，完全合法。
- 依照 WCAG 2.2 SC 1.4.10 Reflow 豁免条款，宽数据表、源代码块、地图、流程图等因表达二维关系而不可强行折行的局部元素，允许在**自身容器内**提供局部横向滚动（`overflow-x: auto; max-width: 100%;`），但页面其余正文、导航与操作栏仍须在 `320px` 宽度下正常重排。

在 320 CSS 像素用键盘到达末列操作和表外下一页。整页裁剪后宽度即使“通过”，看不见的焦点、截断的金额和点不到的重试仍要记录。

- **静态检查（`static`）**：本仓在 `stylelint.config.mjs` 启用 `declaration-block-no-shorthand-property-overrides: true`，并通过 `fixtures/lint/` 正反例夹具与 `scripts/verify-fixtures.mjs` 生产样式路径探针持续验证。
- **真实浏览器测试（`browser`）**：`tests/e2e/rule-explorer.real.spec.ts` 在真实 Chromium 中分别于 `1280×800` 与 `320×640` 视口加载 `Rule Explorer` 与规则详情，断言 `document.documentElement.scrollWidth <= window.innerWidth` 且表单按钮右边界不超过 `320px`。
- **人工评审边界（`manual`）**：静态规则仅能拦截同一声明块内的简写覆盖，跨选择器层叠冲突、400% 缩放与其他业务页面的视觉重排完整度仍须由浏览器实测与人工评审补充核验。

#### 人工评审要点

- 核查同一声明块内是否存在先写长写属性（如 padding-left、background-color、border-top）再写对应简写属性（padding、background、border）的静默覆盖
- 核查主容器与卡片网格是否避免硬编码大于 320px 的固定 width/min-width，并在 Flex/Grid 子项按需声明 min-width: 0 以防长文本或代码块撑破容器
- 核查宽表格、代码块等合法二维内容是否收敛于局部 overflow-x: auto 容器内，且 320px 视口下 documentElement.scrollWidth 不超过 window.innerWidth
- 核查极窄屏下长 URL、规则编号或连续无空格标识符是否配置了 overflow-wrap: anywhere 或合理的截断/滚动策略

---

### FE-CSS-003【推荐】使用语义化 CSS 自定义属性与受控作用域，禁止滥用 !important 与深层选择器

- **English**: Use semantic CSS custom properties and controlled style scoping; avoid !important abuse and deeply nested selectors
- **Summary**: Express theme and design tokens via semantic CSS custom properties (--\*), isolate component styles using scoped conventions or cascade layers, and avoid escalating specificity with !important or fragile deeply nested selectors.
- **适用作用域**：宿主：browser；阶段：authoring / build / client-runtime；语言：css（CSS Custom Properties Level 1 / CSS Cascade Level 5）；浏览器说明：所有现代浏览器（支持 CSS Custom Properties，采用 @layer 时核对目标浏览器基线）；场景：设计令牌、浅暗主题与高对比度样式切换；组件库样式隔离、级联优先级治理与可维护 CSS 架构
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-CSS-001`、`FE-CSS-002`、`FE-CMP-002`

#### 正文规定

1. **采用语义化 CSS 自定义属性（`--*`）管理设计令牌**：
   - 将颜色、表面层级、文字对比色、边框、间距、圆角、阴影与焦点环等可复用视觉属性定义为语义化自定义属性（例如 `--color-surface`、`--color-text-primary`、`--color-border-subtle`、`--color-focus-ring`、`--space-md`）；
   - 推荐区分**基础色板变量**（如 `--palette-slate-900`）与**语义令牌变量**（如 `--color-text-primary: var(--palette-slate-900)`），组件样式只消费语义令牌，使暗色模式、高对比度或品牌换肤只需覆写根节点或容器子树上的语义令牌。
2. **使用受控样式作用域管理层叠顺序**：
   - 组件样式必须通过明确机制隔离作用域（如 CSS Modules、框架 SFC `<style scoped>`、统一组件类名前缀或 CSS `@layer` 分层），严禁在局部业务样式中无约束地改写全局裸元素（如 `button {}`、`a {}`、`ul {}`）影响其他模块。
3. **禁止滥用 `!important` 与高耦合深层选择器**：
   - 严禁通过添加 `!important` 掩盖自家样式表内部的选择器权重冲突；遇到样式覆盖失败时，应优先降低选择器特异度或理顺层叠顺序（而非不断加高权重）；
   - 选择器应优先基于扁平语义类名（常规复合层级不超过 3 层），**避免使用 `#id` 选择器编写外观样式**，也避免书写依赖具体 DOM 嵌套路径的长链路选择器（如 `.page .sidebar div > ul li a span`）。

**复用前核对语义和状态。** 危险按钮和校验错误可能恰好同色。先复用组件已有的危险操作变体，避免用错误文本颜色给它上色。缺少变体时在组件边界补齐默认、悬停、禁用和焦点表现，再检查暗色主题。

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
    --color-surface: #0d1117;
    --color-surface-muted: #161b22;
    --color-text-primary: #e6edf3;
    --color-focus-ring: #58a6ff;
  }
}

/* 2. 受控扁平类选择器 + 消费语义令牌，低特异度易于覆写 */
.rule-card {
  padding: var(--space-md, 1rem);
  border-radius: var(--radius-md, 0.5rem);
  background-color: var(--color-surface);
  color: var(--color-text-primary);
}

.rule-card--selected {
  background-color: var(--color-surface-muted);
}

.rule-card:focus-visible {
  outline: 2px solid var(--color-focus-ring);
  outline-offset: 2px;
}
```

#### 反例

```css
/* 违规一：使用 #id 与 5 层 DOM 结构链式选择器，特异度极高且严重耦合 HTML 结构 */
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

- 无障碍兜底样式（如 `@media (prefers-reduced-motion: reduce)` 关闭非必要长动画、`.sr-only` 类）以及标准状态隐藏工具类（如 `[hidden] { display: none !important; }`）允许审慎使用 `!important` 并配简短意图注释。
- 无法修改源码的第三方遗留 UI 库若直接输出了内联 `style` 属性，允许在独立命名的第三方覆写文件内局部使用 `!important` 并在注释中标明目标包与版本。
- 若使用 `@layer` 组织全局层叠顺序，需先按项目浏览器兼容基线确认目标引擎支持情况，避免在老旧受支持浏览器中丢失整段样式。

将按钮放在普通页面与弹窗中分别切换主题。只在一页用高优先级选择器覆盖颜色，另一处焦点环与背景重合，说明复用遗漏了状态。圆角大小本身不构成可访问性结论。

- **仅人工评审（`manual-only`）**：当前本仓未配置特异度上限或 `!important` 静态规则；即使在业务项目中额外引入 Stylelint 的 `declaration-no-important` 或 `selector-max-compound-selectors`，也只能提供局部语法提示，无法判断令牌命名是否具备真实语义分层或覆盖是否合理。
- **验证建议**：在代码评审中重点核查新增样式文件的作用域边界、自定义属性引用一致性，并在不同主题/高对比度模式下实测组件样式表现。

#### 人工评审要点

- 核查组件样式是否消费语义化自定义属性（如 --color-surface、--color-focus-ring）而非在各处硬编码散落色值或仅用物理色名（--blue-500）耦合暗色主题
- 核查组件样式是否具备清晰的作用域隔离（CSS Modules、SFC scoped、组件前缀类或 @layer），未向全局元素选择器（如 div、span、button）随意注入破坏性样式
- 核查新增的 !important 是否属于无障碍兜底、工具状态类或第三方内联覆盖的明确豁免并附带注释，杜绝通过 !important 解决自家选择器权重冲突
- 核查选择器是否保持扁平（常规不超过 3 层复合嵌套、避免用 #id 选择器写样式），不与具体深层 DOM 标签结构强绑定

---
