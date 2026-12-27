---
id: FE-CSS-003
titleZh: 使用语义化 CSS 自定义属性与受控作用域，避免滥用 !important 与深层选择器
titleEn: Use semantic CSS custom properties and controlled style scoping; avoid !important abuse and deeply nested selectors
summaryEn: Express theme and design tokens via semantic CSS custom properties (--*), scope component selectors and order cascade layers separately, and avoid escalating specificity with !important or fragile deeply nested selectors.
level: 推荐
chapter: '03'
domain: CSS
status: active
introducedIn: '0.1.0'
scope:
  hosts:
    - browser
  phases:
    - authoring
    - build
    - client-runtime
  languages:
    - css
  languageVersion: CSS Custom Properties Level 1 / CSS Cascade Level 5
  browserBaseline: '所有现代浏览器（支持 CSS Custom Properties，采用 @layer 时核对目标浏览器基线）'
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 设计令牌、浅暗主题与高对比度样式切换
    - 组件库样式隔离、级联优先级治理与可维护 CSS 架构
sources:
  - key: w3c-css-variables-1
    basis: 'W3C CSS Custom Properties for Cascading Variables Module Level 1 定义了自定义属性（--*）的级联继承语义与 var(--token, fallback) 动态替换机制，使设计变量可在运行期按 DOM 子树或媒体查询切换而无须重写组件样式规则。'
    boundary: '规范本身仅定义自定义属性的声明、继承与 var() 替换（含计算期无效回退行为），并不规定令牌分层命名法或组件样式隔离方案。'
  - key: w3c-css-cascade-5
    basis: 'W3C CSS Cascading and Inheritance Level 5 定义了来源、!important、级联层（@layer）、选择器特异度与源码顺序的层叠裁决顺序，说明 !important 会反转正常层叠优先级、高特异度选择器会锁定覆盖成本。'
    boundary: '规范说明了层叠裁决机制本身，并未禁止书写高特异度选择器或 !important；限制两者滥用属于凌霄版工程治理推荐规范。'
  - key: lx-engineering-policy
    basis: '凌霄版推荐采用“基础色板 -> 语义令牌”两层自定义属性，结合 CSS Modules / SFC scoped / 显式前缀限定选择器，通过 @layer 管理级联优先级，并将选择器保持扁平低特异度，以消除“!important 军备竞赛”与 DOM 耦合脆弱性。'
    boundary: '本条为【推荐】级样式架构规范，具体作用域实现（CSS Modules、Scoped CSS、BEM 前缀）由项目技术栈按需选用，不强绑单一工具。'
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: '样式令牌语义分层是否合理、组件作用域边界是否清晰以及 !important 是否属于极少数合法豁免无法仅靠通用 linter 判定，须通过代码评审与主题切换实测验证。'
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 核查组件样式是否消费语义化自定义属性（如 --color-surface、--color-focus-ring）而非在各处硬编码散落色值或仅用物理色名（--blue-500）耦合暗色主题
    - 核查组件样式是否具备清晰的作用域隔离（CSS Modules、SFC scoped、组件前缀类），未向全局元素选择器（如 div、span、button）随意注入破坏性样式
    - 核查新增的 !important 是否属于无障碍兜底、工具状态类或第三方内联覆盖的明确豁免并附带注释，杜绝通过 !important 解决自家选择器权重冲突
    - '核查选择器是否保持扁平（常规不超过 3 层复合嵌套、避免用 #id 选择器写样式），不与具体深层 DOM 标签结构强绑定'
exceptions:
  allowed: true
  summary: '无障碍强制降级规则、单职责状态工具类以及隔离覆盖第三方遗留组件内联 style 时，允许有限度使用 !important 并注明原因与边界。'
  conditions:
    - '无障碍兜底样式（如 @media (prefers-reduced-motion: reduce) 中关闭长动画、.sr-only 屏幕阅读器隐藏类）或原子状态属性（如 [hidden]:not([hidden="until-found" i]) { display: none !important; }，排除 until-found 以免破坏页内查找）允许使用 !important'
    - '确需覆盖无法改造源码的第三方组件内联 style 属性时，允许在独立隔离的适配样式文件中局部使用 !important，并注释标明第三方包名、版本与移除条件'
    - '基础排版文章区域（如渲染 Markdown 正文的 .prose 容器）允许按受控父级类限定直接子元素排版标签（如 .prose h3、.prose pre），但不应写多层链式深嵌套'
  approvalAndVerification: '评审任何新增 !important 时须确认是否存在降低既有选择器特异度或调整 @layer 顺序的更优解法，并在浅色/暗色或高对比度主题下验证视觉一致性。'
relatedRules:
  - FE-CSS-001
  - FE-CSS-002
  - FE-CMP-002
  - FE-CSS-005
  - FE-CSS-006
keywords:
  zh:
    - CSS自定义属性
    - 语义令牌
    - 样式作用域
    - 禁止滥用important
    - 选择器特异度
    - 级联层
  en:
    - css custom properties
    - design tokens
    - style scoping
    - css specificity
    - important abuse
    - cascade layers
---

## 正文规定

1. **采用语义化 CSS 自定义属性（`--*`）管理设计令牌**：
   - 将颜色、表面层级、文字对比色、边框、间距、圆角、阴影与焦点环等可复用视觉属性定义为语义化自定义属性（例如 `--color-surface`、`--color-text-primary`、`--color-border-subtle`、`--color-focus-ring`、`--space-md`）；
   - 推荐区分**基础色板变量**（如 `--palette-slate-900`）与**语义令牌变量**（如 `--color-text-primary: var(--palette-slate-900)`），组件样式只消费语义令牌，使暗色模式、高对比度或品牌换肤只需覆写根节点或容器子树上的语义令牌。
2. **使用受控样式作用域管理层叠顺序**：
   - 组件样式应通过明确机制隔离作用域（如 CSS Modules、框架 SFC `<style scoped>`、统一组件类名前缀），避免在局部业务样式中无约束地改写全局裸元素（如 `button {}`、`a {}`、`ul {}`）影响其他模块。
   - `@layer` 排定级联优先级，不会缩小选择器的匹配范围。例如在 `@layer orders` 中写 `button { ... }` 仍会命中订单区外的按钮。把层名当作命名空间会污染其他页面。
3. **避免滥用 `!important` 与高耦合深层选择器**：
   - 不要靠添加 `!important` 掩盖自家样式表内部的选择器权重冲突；遇到样式覆盖失败时，应优先降低选择器特异度或理顺层叠顺序（而非不断加高权重）；
   - 选择器应优先基于扁平语义类名（常规复合层级不超过 3 层），**避免使用 `#id` 选择器编写外观样式**，也避免书写依赖具体 DOM 嵌套路径的长链路选择器（如 `.page .sidebar div > ul li a span`）。

**复用前核对语义和状态。** 危险按钮和校验错误可能恰好同色。先复用组件已有的危险操作变体，避免用错误文本颜色给它上色。缺少变体时在组件边界补齐默认、悬停、禁用和焦点表现，再检查暗色主题。

## 原因与典型错误后果

依照 W3C CSS Cascading and Inheritance Level 5，层叠裁决中 `!important` 与高特异度选择器会破坏“源码后写覆盖前写”的直觉预期：

- **`!important` 军备竞赛**：一处为了图省事加入 `!important`，后续普通声明即使提高特异度也可能无法覆盖它。重要声明在级联层之间优先级反转，不能简单靠把覆盖规则移到最后一层解决；
- **深层 DOM 耦合脆断**：形如 `#app .panel > div > ul > li > button` 的选择器将样式死死绑定在某一代 HTML 结构上，一旦为了无障碍或布局微调增删一层包裹 `<div>`，样式即刻大面积失效；
- **硬编码色值阻碍主题演进**：在几十个样式文件中散落 `#1f2328`、`#ffffff` 而未通过 W3C CSS Custom Properties（`--*`）抽离语义令牌，引入暗色模式或强制高对比度适配时不得不逐文件排查替换，极易遗漏对比度缺陷。

## 正例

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

/* 卡片本身是链接时才给焦点样式；普通容器别加 tabindex 凑焦点 */
a.rule-card:focus-visible {
  outline: 2px solid var(--color-focus-ring);
  outline-offset: 2px;
}
```

## 反例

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

## 例外与不适用条件

- 无障碍兜底样式（如 `@media (prefers-reduced-motion: reduce)` 关闭非必要长动画、`.sr-only` 类）以及标准状态隐藏工具类（如 `[hidden]:not([hidden="until-found" i]) { display: none !important; }`）允许审慎使用 `!important` 并配简短意图注释。选择器里排除 `until-found` 不能省：它靠 UA 的 `content-visibility: hidden` 让页内查找还能找到内容，作者层一条 `display: none !important` 会把这个能力打掉。
- 无法修改源码的第三方遗留 UI 库若直接输出了内联 `style` 属性，允许在独立命名的第三方覆写文件内局部使用 `!important` 并在注释中标明目标包与版本。
- 若使用 `@layer` 组织全局层叠顺序，需先按项目浏览器兼容基线确认目标引擎支持情况，避免在老旧受支持浏览器中丢失整段样式。

## 检查方式与覆盖边界

将按钮放在普通页面与弹窗中分别切换主题。只在一页用高优先级选择器覆盖颜色，另一处焦点环与背景重合，说明复用遗漏了状态。圆角大小本身不构成可访问性结论。

- **仅人工评审（`manual-only`）**：当前本仓未配置特异度上限或 `!important` 静态规则；即使在业务项目中额外引入 Stylelint 的 `declaration-no-important` 或 `selector-max-compound-selectors`，也只能提供局部语法提示，无法判断令牌命名是否具备真实语义分层或覆盖是否合理。
- **验证建议**：在代码评审中重点核查新增样式文件的作用域边界、自定义属性引用一致性，并在不同主题/高对比度模式下实测组件样式表现。
