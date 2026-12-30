# FE-HTML-005 · Keep row links separate from actions

**执行摘要** 把行导航与独立操作分开，区分事件传播和默认行为。

> v1.0.1 · 【强制】 · Render adjacent links and buttons. Scope delegated clicks to the intended action and its row in the target list, and cancel only the default behavior you actually replace.

**适用** 宿主 browser/universal；阶段 authoring/ssr/client-runtime/test；语言 html/javascript/typescript (HTML Living Standard)

**场景信号** 带下载、收藏或撤销按钮的可点击行及动态列表事件委托

## 正文规定

不得在链接中放独立按钮，或在按钮里嵌入其他交互控件。将标题链接和操作按钮并列。委托监听时从实际点击目标向上匹配业务动作，再核对所属行和列表。`aria-pressed` 表达状态，不能用来认定收藏动作。

只有接管浏览器默认动作时才调用 `preventDefault()`，并确认事件可取消且监听器不是被动的。`stopPropagation()` 不会取消导航，也不会阻止同一轮中同一节点余下的监听器。

## 验证方法

静态检查 + 浏览器测试 + 人工评审（ESLint `no-restricted-syntax`） · 部分自动覆盖（需辅以测试/人工评审）

- 检查动作标识和所属行。点击文字、图标或用键盘激活时，只有目标按钮切换一次，焦点离开后仍能辨认状态。

**例外** 链接可以包含非交互的图文。

**关联规则** [FE-HTML-001](./FE-HTML-001.md)、[FE-HTML-002](./FE-HTML-002.md)、[FE-PERF-003](./FE-PERF-003.md)、[FE-CSS-006](./FE-CSS-006.md)、[FE-A11Y-006](./FE-A11Y-006.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-HTML-005 原条款](../references/01-foundations-html-css.md#fe-html-005)，读到下一条规则前停止。
