---
id: FE-CSS-006
titleZh: 让交互状态在换肤、触控和减少动效时仍可辨认
titleEn: Keep controls legible across themes and input methods
summaryEn: Make focus, pressed and disabled states distinct. Add motion only as an enhancement and verify state changes without animation events.
level: 推荐
chapter: '03'
domain: CSS
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - browser
    - universal
  phases:
    - authoring
    - client-runtime
    - test
  languages:
    - css
  languageVersion: Media Queries 5 / CSS custom properties
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 主题切换、可切换按钮、触摸屏和键盘导航
sources:
  - key: w3c-css-preferences
    basis: 媒体特性可以查询偏好的配色和减少动态效果的要求。
    boundary: 偏好查询不自动完成主题设计。
  - key: w3c-wcag22
    basis: 本条仅引用 1.4.1（不只靠颜色表达信息）与 2.4.7（可见焦点），非文本对比另按 1.4.11 核对；登记表 section 中其余准则不构成本条依据。
    boundary: 这些要求不限定品牌颜色和动画时长。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 本仓没有业务主题状态矩阵的自动截图或读屏验证，需评审实际控件。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 在深浅主题下先核对按钮同时获得焦点和选中状态的样子，再禁用，核对焦点去向和选中边框是否还在。关闭动画后仅用键盘重做流程，核对焦点与真实动作次数。
exceptions:
  allowed: true
  summary: 没有交互的文本无需模拟悬停状态。
  conditions:
    - 必须观察运动轨迹的专业视图可保留必要动效，提供暂停或分步查看方式。
  approvalAndVerification: 区分必要信息与装饰反馈，核对可操作替代路径。
relatedRules:
  - FE-CSS-003
  - FE-CSS-008
  - FE-A11Y-001
  - FE-A11Y-003
  - FE-A11Y-009
keywords:
  zh:
    - 主题切换
    - 禁用状态
    - 悬停
    - 聚焦
    - 减少动效
    - 深浅主题
  en:
    - dark mode
    - disabled state
    - focus visible
    - hover
    - reduced motion
---

## 正文规定

为默认、悬停、键盘焦点、按下和禁用状态分别检查文字、边界和反馈。切换按钮的选中态用语义属性驱动，同时提供形状或文字变化。用控件本身的行为约束禁用，不能只降低透明度。

主题支持“跟随系统”时，仅在该模式读取系统偏好。动效可在 `no-preference` 下增强，关闭动画仍应能完成状态转换和焦点交接。强制颜色模式（`forced-colors`）下再核一遍边框和焦点轮廓，别只靠背景色区分状态，那个模式下背景色会被系统色接管。

## 原因与典型错误后果

只在 `:hover` 下出现的操作在触屏上难以发现。若依赖 `transitionend` 才移除遮罩，禁用动画后就可能留下看不见的拦截层。

## 正例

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

## 反例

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

## 例外与不适用条件

没有交互的文本无需模拟悬停状态。必须观察运动轨迹的专业视图可保留必要动效，提供暂停或分步查看方式。

## 检查方式与覆盖边界

在深浅主题下先核对按钮同时获得焦点和选中状态的样子，再禁用，核对焦点去向和选中边框是否还在。关闭动画后仅用键盘重做流程，核对焦点与真实动作次数。

本仓没有业务主题状态矩阵的自动截图或读屏验证，需评审实际控件。
