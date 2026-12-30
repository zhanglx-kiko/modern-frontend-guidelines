# FE-CMP-001 · Maintain a single source of truth by deriving computable data instead of storing redundant state copies

**执行摘要** 坚持单一权威状态源，可计算数据必须实时派生而非维护冗余副本。

> v1.0.1 · 【强制】 · Store only minimal canonical state as the single source of truth and derive filtered lists, counts, selections, and validation flags reactively on demand across frameworks rather than syncing duplicate state copies.

**适用** 宿主 browser/universal；阶段 authoring/ssr/client-runtime/test；语言 typescript/javascript

**场景信号** 列表筛选、排序、统计计数与当前选中项关联状态；表单校验状态、购物车汇总金额与跨组件共享状态设计

**必读正文** 原条款另有列表要求。执行或审核前必须提取[FE-CMP-001 原条款](../references/03-components-react.md#fe-cmp-001)的「正文规定」，逐项核对。请在 Skill 根目录运行 `node scripts/lookup.mjs --spec FE-CMP-001`。

## 执行要求摘录

**先确认派生所需的数据是否齐全。** 本地拥有全部订单时可由筛选结果求条数。服务端只返回当前页时，`rows.length` 只能表示本页条数。查询总数、权限判定和结算价等要保留权威结果及其适用条件，不能从局部数据猜测。

## 验证方法

人工评审 · 仅人工评审

- 核查状态结构中是否同时存储了源集合与可计算副本（如同时存 items 与 filteredItems、filteredCount、selectedItem 整对象副本）
- 核查选中项是否仅保存唯一标识（selectedId）并在读取时从源集合实时查出，避免源列表刷新后详情展示过期副本
- 核查是否存在用 useEffect / watch / effect / $effect 监听某状态变更并立刻 setState 写入派生值的反模式

**例外** 表单本地编辑草稿（明确与上游初始值解耦）以及经实测剖析确需缓存的重型纯计算（采用框架官方记忆化派生原语）属于合理例外，但禁止用副作用同步冗余副本。

**关联规则** [FE-REACT-003](./FE-REACT-003.md)、[FE-VUE-001](./FE-VUE-001.md)、[FE-ANG-001](./FE-ANG-001.md)、[FE-SVELTE-001](./FE-SVELTE-001.md)、[FE-CMP-003](./FE-CMP-003.md)、[FE-CMP-004](./FE-CMP-004.md)、[FE-CMP-005](./FE-CMP-005.md)

按手册自动生成。例外或证据只查同一条款，读到下一条规则前停止。
