# FE-SVELTE-005 · Use $state.raw for measured bulk reads with replacement updates

**执行摘要** 大批只读数据可用 $state.raw 并整体替换。

> v1.0.1 · 【参考】 · Use raw state for replace-only snapshots when proxy overhead matters. Keep frequently edited fields reactive and reassign the container on changes.

**适用** 宿主 browser/universal；阶段 authoring/client-runtime；语言 typescript/javascript (TypeScript 6.0 / ES2022+)；框架 Svelte 5.x

**场景信号** 大型报表按批替换结果，本地只展示与筛选

## 正文规定

经测量确认大批只读记录的代理开销明显时，可把整批快照放入 `$state.raw`。以新数组替换快照，选中、草稿等频繁编辑的数据单独管理。对外用只读类型明确快照边界，避免将原地修改当作刷新信号。

## 验证方法

人工评审 · 仅人工评审

- 是否仍有代码依赖原地 push 或深层字段赋值自动刷新界面？

**例外** 需要细粒度编辑时可继续使用普通 $state。

**关联规则** [FE-SVELTE-001](./FE-SVELTE-001.md)、[FE-PERF-002](./FE-PERF-002.md)、[FE-CMP-001](./FE-CMP-001.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-SVELTE-005 原条款](../references/04-vue-angular-svelte.md#fe-svelte-005)，读到下一条规则前停止。
