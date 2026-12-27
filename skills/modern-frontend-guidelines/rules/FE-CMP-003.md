# FE-CMP-003 · Bind row state and actions to a stable identity

**执行摘要** 让列表状态跟随业务对象，拒绝按行号提交。

> v1.0.0 · 【强制】 · Use stable keys and selected IDs. After reordering or filtering, derive the visible selection and verify the action target independently of its position.

**适用** 宿主 browser/universal；阶段 authoring/ssr/client-runtime/test；语言 javascript/typescript (ES2022+ / TypeScript 6.0)

**场景信号** 排序、筛选、虚拟列表和批量勾选操作

## 正文规定

能插入、重排或复用的行，必须用稳定且在对应集合内唯一的身份关联组件状态、草稿与操作对象。不得用当前下标、可变名称或每次渲染新生成的随机数承担这一职责。编号只在租户内唯一时，还要隔离租户；复合键须用结构化编码（如 `JSON.stringify([tenantId, id])`），不得用冒号等分隔符拼接——租户或编号含分隔符时拼接键会碰撞串户。

区分三种标识。渲染键用于匹配实例，业务标识用于读写，DOM 标识用于标签和说明关联。新增未保存行可在创建时分配本地键，收到服务器编号后明确如何保留编辑状态。

## 验证方法

静态检查 + 人工评审（eslint-plugin-vue `vue/require-v-for-key`、ESLint `no-restricted-syntax`、ESLint `lingxiao/no-index-key`） · 部分自动覆盖（需辅以测试/人工评审）

- 在 A、B 中选 B 并填写草稿，倒序后检查草稿和选中仍属于 B。筛掉 B 后批量目标为空、选中集合默认保留，恢复筛选后自动复选；详情是否保留另见 FE-CMP-001。

**例外** 完全固定的无状态展示项可以按位置渲染。

**关联规则** [FE-REACT-004](./FE-REACT-004.md)、[FE-CMP-001](./FE-CMP-001.md)、[FE-HTML-002](./FE-HTML-002.md)、[FE-API-002](./FE-API-002.md)、[FE-VUE-003](./FE-VUE-003.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-CMP-003 原条款](../references/03-components-react.md#fe-cmp-003)，读到下一条规则前停止。
