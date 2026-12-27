# FE-CSS-001 · Disallow meaningless duplicate ordinary property declarations in CSS blocks

**执行摘要** 避免无意义的重复普通属性声明。

> v0.1.0 · 【强制】 · Avoid redundant duplicate CSS properties within the same declaration block while explicitly permitting consecutive different-value browser fallbacks enforced via Stylelint 18.

**适用** 宿主 browser；阶段 authoring/build；语言 css (CSS Cascading and Inheritance Level 5)；浏览器 现代浏览器；必要降级回退允许使用连续不同值声明

**场景信号** 普通 CSS 声明块编写与样式重构；渐进增强下的浏览器属性回退声明

**必读正文** 原条款另有列表要求。执行或审核前必须提取[FE-CSS-001 原条款](../references/01-foundations-html-css.md#fe-css-001)的「正文规定」，逐项核对。请在 Skill 根目录运行 `node scripts/lookup.mjs --spec FE-CSS-001`。

## 验证方法

静态检查 + 人工评审（Stylelint `declaration-block-no-duplicate-properties`） · 部分自动覆盖（需辅以测试/人工评审）

- 确认放行的连续不同值声明确实对应真实浏览器降级或新旧单位回退，而非复制粘贴遗留的废弃值
- 核对自定义属性（--\*）或预处理器（Sass/Less）变量展开后是否产生隐蔽覆盖
- 核对简写属性覆盖长写属性的风险（由正式规则 FE-CSS-002 与 Stylelint declaration-block-no-shorthand-property-overrides 协同检查）

**例外** 允许在同一声明块中紧邻编写不同值的普通属性以实现渐进增强回退，但回退值与现代值必须紧邻书写并具有清晰意图。

**关联规则** [FE-A11Y-001](./FE-A11Y-001.md)、[FE-CSS-007](./FE-CSS-007.md)

按手册自动生成。例外或证据只查同一条款，读到下一条规则前停止。
