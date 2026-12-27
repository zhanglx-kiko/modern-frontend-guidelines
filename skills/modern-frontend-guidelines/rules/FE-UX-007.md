# FE-UX-007 · Preserve meaning across locales, text directions and themes

**执行摘要** 让翻译、方向与主题变化保留操作含义。

> v1.0.0 · 【推荐】 · Use complete translated messages, isolate mixed-direction identifiers and keep values and actions intact when the locale, theme or content changes.

**适用** 宿主 browser；阶段 authoring/client-runtime/test；语言 html/css/javascript

**场景信号** 国际化后台、深浅主题、双向文本和用户生成的长内容

## 正文规定

按完整语义翻译带数量、性别或顺序变化的消息，用具名占位符保留对象与单位。数量和日期按约定地区格式显示，提交仍使用原契约值。声明页面语言，片段语言变化时按实际需要标记。语言与书写方向分别设置，方向未知的用户输入应与周围标点和编号隔离。

在支持的主题与语言之间切换时，保留同一任务的焦点、选择和未提交值。布局允许按钮和错误信息增长。不得以省略号隐藏区分两个对象的唯一后缀。若列表确需截断，键盘和触控也要能获取完整内容。深浅主题都要检查错误、选中与焦点，见 `FE-A11Y-006`。

## 验证方法

人工评审 · 仅人工评审

- 双向文本中的编号、负号和标点是否仍对应正确对象？
- 主题或语言改变时草稿、焦点与已选项是否保留？

**例外** 单语言项目不必增加语言切换器。

**关联规则** [FE-A11Y-003](./FE-A11Y-003.md)、[FE-A11Y-009](./FE-A11Y-009.md)、[FE-A11Y-006](./FE-A11Y-006.md)、[FE-CSS-003](./FE-CSS-003.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-UX-007 原条款](../references/07-ux-a11y.md#fe-ux-007)，读到下一条规则前停止。
