# FE-CMP-004 · Separate controlled values from versioned drafts

**执行摘要** 区分受控值、初始值和带版本的编辑草稿。

> v1.0.0 · 【推荐】 · Choose an owner for each field. Initialize a draft once per editing session and reconcile background changes without overwriting dirty input.

**适用** 宿主 browser/universal；阶段 authoring/ssr/client-runtime/test；语言 javascript/typescript (ES2022+ / TypeScript 6.0)

**场景信号** 新增编辑共用表单、后台刷新和切换记录

## 正文规定

同一个字段只选一个当前值所有者。受控模式读取上游 `value` 并报告变更意图。非受控模式只在初始化或明确重置时采用 `defaultValue`，不要每次收到新属性都重置用户输入。不同字段可采用不同模式。

进入编辑时记下对象、基准版本和基准内容快照，新增时单独建立空草稿。是否真有分歧以草稿与基准快照比较为准：改了又改回原值等于没改，后台推新版时应直接采用，不得因保守的 dirty 标记误报冲突。后台刷新可以更新未改动的表单。已修改时保留草稿并提示冲突，不得偷偷把基准版本替换为新版本。切换记录前决定保存、暂存还是放弃。

## 验证方法

人工评审 · 仅人工评审

- 编辑甲的版本 3 并输入新名称，再推送版本 4。检查名称和基准版本 3 都保留，同时提示冲突。未修改的对照组应显示版本 4。

**例外** 只读详情可始终跟随权威数据。

**关联规则** [FE-CMP-001](./FE-CMP-001.md)、[FE-CMP-002](./FE-CMP-002.md)、[FE-UX-002](./FE-UX-002.md)、[FE-API-002](./FE-API-002.md)、[FE-CMP-007](./FE-CMP-007.md)、[FE-VUE-004](./FE-VUE-004.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-CMP-004 原条款](../references/03-components-react.md#fe-cmp-004)，读到下一条规则前停止。
