# FE-CSS-006 · Keep controls legible across themes and input methods

**执行摘要** 让交互状态在换肤、触控和减少动效时仍可辨认。

> v1.0.1 · 【推荐】 · Make focus, pressed and disabled states distinct. Add motion only as an enhancement and verify state changes without animation events.

**适用** 宿主 browser/universal；阶段 authoring/client-runtime/test；语言 css (Media Queries 5 / CSS custom properties)

**场景信号** 主题切换、可切换按钮、触摸屏和键盘导航

## 正文规定

为默认、悬停、键盘焦点、按下和禁用状态分别检查文字、边界和反馈。切换按钮的选中态用语义属性驱动，同时提供形状或文字变化。用控件本身的行为约束禁用，不能只降低透明度。

主题支持“跟随系统”时，仅在该模式读取系统偏好。动效可在 `no-preference` 下增强，关闭动画仍应能完成状态转换和焦点交接。强制颜色模式（`forced-colors`）下再核一遍边框和焦点轮廓，别只靠背景色区分状态，那个模式下背景色会被系统色接管。

## 验证方法

人工评审 · 仅人工评审

- 在深浅主题下先核对按钮同时获得焦点和选中状态的样子，再禁用，核对焦点去向和选中边框是否还在。关闭动画后仅用键盘重做流程，核对焦点与真实动作次数。

**例外** 没有交互的文本无需模拟悬停状态。

**关联规则** [FE-CSS-003](./FE-CSS-003.md)、[FE-CSS-008](./FE-CSS-008.md)、[FE-A11Y-001](./FE-A11Y-001.md)、[FE-A11Y-003](./FE-A11Y-003.md)、[FE-A11Y-009](./FE-A11Y-009.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-CSS-006 原条款](../references/01-foundations-html-css.md#fe-css-006)，读到下一条规则前停止。
