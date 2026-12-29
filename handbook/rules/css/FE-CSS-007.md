---
id: FE-CSS-007
titleZh: 移动端按视口变化与安全区域布置底部操作
titleEn: Allow for viewport changes and safe areas
summaryEn: Use viewport units and safe insets as enhancements. Preserve a scroll path to the final field and action while the keyboard is open.
level: 参考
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
  languageVersion: CSS Values 4 / Environment Variables 1
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 全屏表单、粘性页脚和沉浸式移动页面
  browserBaseline: 动态单位和 env() 按目标环境渐进启用
sources:
  - key: w3c-css-viewports
    basis: 动态视口尺寸会考虑浏览器界面变化，覆盖内容的键盘未必影响视口单位。
    boundary: dvh 不保证当前输入框不被软键盘遮挡。
  - key: w3c-css-safe-area
    basis: 安全区域变量描述视口边缘到安全矩形的距离。
    boundary: 边距可能为零，不代表键盘高度。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 桌面模拟窄屏不能替代实机软键盘、刘海和系统手势区域验证，本仓未覆盖这些设备。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 在横竖屏分别聚焦最后一项，呼出键盘并触发两行错误，再收起工具栏。确认能看到错误、改值并提交，且底部没有重复留白。
exceptions:
  allowed: true
  summary: 内嵌面板通常应服从父容器尺寸。
  conditions:
    - 固定工作区可独立滚动，前提是输入、错误提示与主要操作均能到达。
  approvalAndVerification: 分别在真实设备和目标 WebView 检查宿主边距与键盘策略。
relatedRules:
  - FE-CSS-001
  - FE-CSS-004
  - FE-A11Y-003
keywords:
  zh:
    - 动态视口
    - 安全区域
    - 软键盘遮挡
    - 底部按钮
    - 移动端布局
    - 背景滚动
    - 底部按钮被挡
    - 键盘顶起页面
  en:
    - dynamic viewport
    - safe area
    - virtual keyboard
    - dvh
    - sticky footer
---

## 正文规定

普通表单优先保留文档滚动。短页需要撑满视口时可以用最小高度，内容增长后让页面自然延长。贴边操作区考虑安全区域，已有宿主处理时避免重复留白。用 `env(safe-area-inset-*)` 有个前提：viewport meta 必须带 `viewport-fit=cover`，不带的话 iOS Safari 里 inset 恒为 0，留白写了也白写；带上 cover 之后内容会铺到刘海和手势区下面，其余三边（横屏的左右、顶部）也要一并处理。

`svh` 对应较小视口，`dvh` 随动态界面变化。需要稳定排版时评估前者，需要跟随工具栏时评估后者。两者都不能单独证明软键盘出现后的可用性。

## 原因与典型错误后果

固定 `100vh` 后禁用外层滚动，地址栏、横屏或多行校验错误都可能把末尾输入框和提交按钮推到不可达区域。

## 正例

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

## 反例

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

## 例外与不适用条件

内嵌面板通常应服从父容器尺寸。固定工作区可独立滚动，前提是输入、错误提示与主要操作均能到达。

## 检查方式与覆盖边界

在横竖屏分别聚焦最后一项，呼出键盘并触发两行错误，再收起工具栏。确认能看到错误、改值并提交，且底部没有重复留白。

桌面模拟窄屏不能替代实机软键盘、刘海和系统手势区域验证，本仓未覆盖这些设备。
