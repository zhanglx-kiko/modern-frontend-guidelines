# FE-CSS-007 · Allow for viewport changes and safe areas

**执行摘要** 移动端按视口变化与安全区域布置底部操作。

> v1.0.1 · 【参考】 · Use viewport units and safe insets as enhancements. Preserve a scroll path to the final field and action while the keyboard is open.

**适用** 宿主 browser/universal；阶段 authoring/client-runtime/test；语言 css (CSS Values 4 / Environment Variables 1)；浏览器 动态单位和 env() 按目标环境渐进启用

**场景信号** 全屏表单、粘性页脚和沉浸式移动页面

## 正文规定

普通表单优先保留文档滚动。短页需要撑满视口时可以用最小高度，内容增长后让页面自然延长。贴边操作区考虑安全区域，已有宿主处理时避免重复留白。用 `env(safe-area-inset-*)` 有个前提：viewport meta 必须带 `viewport-fit=cover`，不带的话 iOS Safari 里 inset 恒为 0，留白写了也白写；带上 cover 之后内容会铺到刘海和手势区下面，其余三边（横屏的左右、顶部）也要一并处理。

`svh` 对应较小视口，`dvh` 随动态界面变化。需要稳定排版时评估前者，需要跟随工具栏时评估后者。两者都不能单独证明软键盘出现后的可用性。

## 验证方法

人工评审 · 仅人工评审

- 在横竖屏分别聚焦最后一项，呼出键盘并触发两行错误，再收起工具栏。确认能看到错误、改值并提交，且底部没有重复留白。

**例外** 内嵌面板通常应服从父容器尺寸。

**关联规则** [FE-CSS-001](./FE-CSS-001.md)、[FE-CSS-004](./FE-CSS-004.md)、[FE-A11Y-003](./FE-A11Y-003.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-CSS-007 原条款](../references/01-foundations-html-css.md#fe-css-007)，读到下一条规则前停止。
