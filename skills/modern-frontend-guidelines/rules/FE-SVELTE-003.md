# FE-SVELTE-003 · Preserve Svelte rows with keyed each and scope resets with key blocks

**执行摘要** Svelte 用带键 each 保留行实例，用 key 块限定重建区域。

> v1.0.1 · 【推荐】 · Use a stable per-row key for moves and a key block only where a changed identity should destroy and recreate local state.

**适用** 宿主 browser/universal；阶段 authoring/client-runtime；语言 typescript/javascript (TypeScript 6.0 / ES2022+)；框架 Svelte 5.x

**场景信号** 多附件重排和单个预览器切换，列表与预览状态寿命不同

## 正文规定

对有局部编辑或焦点的集合，使用带键的 `{#each}`。刷新会创建新对象时，优先选跨刷新稳定的字符串或数字。确实需要初始化新实例的单个区域，可用 `{#key}` 限定重建范围。

切换附件预览不应清空整张单据。若预览器本身允许编辑，先按离开策略保存或确认，再更新选中标识。

## 验证方法

静态检查 + 人工评审（eslint-plugin-svelte `svelte/require-each-key`） · 部分自动覆盖（需辅以测试/人工评审）

- 预览目标改变时，哪些组件应释放资源？哪些输入必须保留？

**例外** 无状态固定占位行可省略业务键。

**关联规则** [FE-SVELTE-002](./FE-SVELTE-002.md)、[FE-PERF-003](./FE-PERF-003.md)、[FE-REACT-004](./FE-REACT-004.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-SVELTE-003 原条款](../references/04-vue-angular-svelte.md#fe-svelte-003)，读到下一条规则前停止。
