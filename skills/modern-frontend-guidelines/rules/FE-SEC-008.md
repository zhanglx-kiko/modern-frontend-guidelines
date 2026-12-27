# FE-SEC-008 · Explicitly declare rel="noopener noreferrer" when opening external links in a new window

**执行摘要** 外部链接新窗口打开应显式声明 rel="noopener noreferrer"。

> v1.0.0 · 【推荐】 · Protect external target="_blank" links and window.open calls with an explicit rel="noopener noreferrer" (or the noopener,noreferrer feature string) instead of relying on implicit browser defaults.

**适用** 宿主 browser；阶段 authoring/client-runtime；语言 html/typescript/javascript；浏览器 所有现代桌面与移动浏览器

**场景信号** 外部链接新窗口打开（target="_blank"）与 window.open 外链调用

**摘录未收全** 以上内容只是执行要求摘录。判断偏离、例外或适用边界时，请打开[FE-SEC-008 原条款](../references/08-perf-security.md#fe-sec-008)，不要仅凭本卡摘录作出结论。

## 验证方法

静态检查 + 人工评审（ESLint `lingxiao/no-blank-without-rel`、eslint-plugin-vue `vue/no-template-target-blank`） · 部分自动覆盖（需辅以测试/人工评审）

- 核查所有使用 target="_blank" 打开外部站点的链接及 window.open 外链调用是否显式配置 rel="noopener noreferrer"（或 noopener,noreferrer 特性参数）

**例外** 仅受控同源协作弹窗存在适用界定说明；跨站外部链接仍应保持显式声明。

**关联规则** [FE-SEC-002](./FE-SEC-002.md)、[FE-SEC-009](./FE-SEC-009.md)、[FE-HTML-005](./FE-HTML-005.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-SEC-008 原条款](../references/08-perf-security.md#fe-sec-008)，读到下一条规则前停止。
