---
id: FE-CSS-003
titleZh: 使用语义化 CSS 自定义属性与受控样式作用域
titleEn: Use semantic CSS custom properties and controlled style scoping
summaryEn: Express theme and design tokens via semantic CSS custom properties (--*) and scope component selectors so styles do not leak globally. Cascade layers and specificity are governed by FE-CSS-008.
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
  languageVersion: CSS Custom Properties Level 1
  browserBaseline: '所有现代浏览器（支持 CSS Custom Properties）'
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 设计令牌、浅暗主题与高对比度样式切换
    - 组件库样式隔离与可维护 CSS 架构
sources:
  - key: w3c-css-variables-1
    basis: 'W3C CSS Custom Properties for Cascading Variables Module Level 1 定义了自定义属性（--*）的级联继承语义与 var(--token, fallback) 动态替换机制，使设计变量可在运行期按 DOM 子树或媒体查询切换而无须重写组件样式规则。'
    boundary: '规范本身仅定义自定义属性的声明、继承与 var() 替换（含计算期无效回退行为），并不规定令牌分层命名法或组件样式隔离方案。'
  - key: lx-engineering-policy
    basis: '凌霄版推荐采用“基础色板 -> 语义令牌”两层自定义属性，结合 CSS Modules / SFC scoped / 显式前缀限定选择器作用域；级联层与特异度治理见 FE-CSS-008。'
    boundary: '本条为【推荐】级样式架构规范，具体作用域实现（CSS Modules、Scoped CSS、BEM 前缀）由项目技术栈按需选用，不强绑单一工具。'
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: '样式令牌语义分层是否合理、组件作用域边界是否清晰无法仅靠通用 linter 判定，须通过代码评审与主题切换实测验证。'
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 核查组件样式是否消费语义化自定义属性（如 --color-surface、--color-focus-ring）而非在各处硬编码散落色值或仅用物理色名（--blue-500）耦合暗色主题
    - 核查组件样式是否具备清晰的作用域隔离（CSS Modules、SFC scoped、组件前缀类），未向全局元素选择器（如 div、span、button）随意注入破坏性样式
exceptions:
  allowed: true
  summary: '基础排版区域与第三方隔离适配存在作用域界定说明；!important 豁免见 FE-CSS-008。'
  conditions:
    - '基础排版文章区域（如渲染 Markdown 正文的 .prose 容器）允许按受控父级类限定直接子元素排版标签（如 .prose h3、.prose pre），但不应写多层链式深嵌套'
  approvalAndVerification: '评审新增样式时核对令牌语义与作用域边界，并在浅色/暗色或高对比度主题下验证视觉一致性。'
relatedRules:
  - FE-CSS-001
  - FE-CSS-002
  - FE-CMP-002
  - FE-CSS-005
  - FE-CSS-006
  - FE-CSS-008
keywords:
  zh:
    - CSS自定义属性
    - 语义令牌
    - 样式作用域
  en:
    - css custom properties
    - design tokens
    - style scoping
---

## 正文规定

1. **采用语义化 CSS 自定义属性（`--*`）管理设计令牌**：
   - 将颜色、表面层级、文字对比色、边框、间距、圆角、阴影与焦点环等可复用视觉属性定义为语义化自定义属性（例如 `--color-surface`、`--color-text-primary`、`--color-border-subtle`、`--color-focus-ring`、`--space-md`）；
   - 推荐区分**基础色板变量**（如 `--palette-slate-900`）与**语义令牌变量**（如 `--color-text-primary: var(--palette-slate-900)`），组件样式只消费语义令牌，使暗色模式、高对比度或品牌换肤只需覆写根节点或容器子树上的语义令牌。
2. **使用受控样式作用域隔离组件样式**：
   - 组件样式应通过明确机制隔离作用域（如 CSS Modules、框架 SFC `<style scoped>`、统一组件类名前缀），避免在局部业务样式中无约束地改写全局裸元素（如 `button {}`、`a {}`、`ul {}`）影响其他模块。
   - 级联层与特异度治理见 `FE-CSS-008`：`@layer` 只排定层叠顺序，不缩小选择器匹配范围，不能代替作用域隔离。

**复用前核对语义和状态。** 危险按钮和校验错误可能恰好同色。先复用组件已有的危险操作变体，避免用错误文本颜色给它上色。缺少变体时在组件边界补齐默认、悬停、禁用和焦点表现，再检查暗色主题。

## 原因与典型错误后果

- **作用域泄漏污染全局**：在局部业务样式中无约束改写全局裸元素（如 `button {}`），会让其他模块的按钮、链接一起变形，排查时还找不到来源；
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

## 反例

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

## 例外与不适用条件

- 基础排版文章区域（如渲染 Markdown 正文的 `.prose` 容器）允许按受控父级类限定直接子元素排版标签（如 `.prose h3`、`.prose pre`），但不应写多层链式深嵌套（深层选择器治理见 `FE-CSS-008`）。
- 全局基础样式（重置、排版基线）可放在明确命名的全局层统一维护，不算作用域泄漏；业务组件样式不得借此改写裸元素。

## 检查方式与覆盖边界

将按钮放在普通页面与弹窗中分别切换主题。只在一页用高优先级选择器覆盖颜色，另一处焦点环与背景重合，说明复用遗漏了状态。圆角大小本身不构成可访问性结论。

- **仅人工评审（`manual-only`）**：通用 linter 无法判断令牌命名是否具备真实语义分层、作用域边界是否清晰，须人工评审。
- **验证建议**：在代码评审中重点核查新增样式文件的作用域边界、自定义属性引用一致性，并在不同主题/高对比度模式下实测组件样式表现。
