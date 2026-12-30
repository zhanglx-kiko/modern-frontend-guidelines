# FE-UX-005 · Bind selection to records and show the scope of bulk actions

**执行摘要** 让表格选中项跟随业务记录，明确批量操作范围。

> v1.0.1 · 【强制】 · Keep selected IDs stable through sorting. Tell users whether they selected the current page or all matches and verify the final target set before acting.

**适用** 宿主 browser；阶段 authoring/client-runtime/test；语言 html/javascript

**场景信号** 待审批表格、跨页多选与筛选后批量操作

## 正文规定

勾选一笔记录后，无论升降序或刷新如何改变行位置，仍要选中原记录。用稳定、作用域内唯一的业务标识保存集合。让复选框名称包含可区分的对象，表头表明排序列和方向。普通数据表优先保留原生表头关联，排序动作提供键盘可达的按钮。

- 区分“选中本页 20 项”和“选中全部 327 条匹配结果”。前者只操作当前可选项，部分选中时正确表达混合状态。后者要有可核实的服务端查询范围、排除项和总数语义。
- 翻页、重筛和可见权限变化时，按约定清空或显式标出仍保留的选择数及取消入口。已失去授权的项不得作为有效目标继续提交。
- 执行前核对对象和数量。提交时冻结范围。若执行时才计算匹配集合，明确会包含之后匹配的记录。部分成功按 `FE-API-006` 处理。

## 验证方法

浏览器测试 + 人工评审 · 部分自动覆盖（需辅以测试/人工评审）

- 筛选、翻页或权限改变后，用户能否看清实际影响范围？
- 批量执行请求中的标识是否与确认时的清单一致？

**例外** 纯只读列表可以省略选择功能。

**关联规则** [FE-CMP-003](./FE-CMP-003.md)、[FE-API-003](./FE-API-003.md)、[FE-API-006](./FE-API-006.md)、[FE-UX-006](./FE-UX-006.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-UX-005 原条款](../references/07-ux-a11y.md#fe-ux-005)，读到下一条规则前停止。
