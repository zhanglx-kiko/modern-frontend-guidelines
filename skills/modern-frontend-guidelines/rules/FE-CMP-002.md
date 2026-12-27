# FE-CMP-002 · Keep components focused with unidirectional data flow contracts and reuse existing base components

**执行摘要** 保持组件单一职责与单向数据流契约，优先复用既有基础组件。

> v1.0.0 · 【推荐】 · Design components around a single clear responsibility with explicit unidirectional input/output contracts, never mutate parent-owned props in place, and reuse existing base UI components before introducing parallel wrappers.

**适用** 宿主 browser/universal；阶段 authoring/ssr/client-runtime/test；语言 typescript/javascript/html

**场景信号** 展示型基础组件与业务容器组件分层设计；组件 Props/事件契约定义、基础组件库复用与 AI 协作新增页面模块

**摘录未收全** 以上内容只是执行要求摘录。判断偏离、例外或适用边界时，请打开[FE-CMP-002 原条款](../references/03-components-react.md#fe-cmp-002)，不要仅凭本卡摘录作出结论。

## 执行要求摘录

**用一个真实任务决定复用范围。** 接到“给详情页加删除确认”时，先找列表页已有弹窗，核对标题关联、危险动作、等待中防重、失败保留和关闭还焦。只差按钮文字时传入文案。需要不同权限或批量部分成功时，把业务分支放在调用方。

## 验证方法

人工评审 · 仅人工评审

- 核查组件是否存在直接修改父级传入 props 或原地修改父级对象嵌套字段（如 props.filter.level = ...）的行为
- 核查新增展示组件是否将远程请求、路由跳转或全局存储读写耦合进底层 UI 原语，导致组件无法独立测试与复用
- 核查新增按钮、输入框、筛选条、空态卡片或弹窗前，是否已检索仓库既有基础组件并优先复用，避免平行封装相似组件

**例外** 允许按框架官方受控协议使用双向绑定语法糖；既有基础组件确因无障碍、安全或交互差异无法满足需求时，允许经说明后新建专用组件。

**关联规则** [FE-CMP-001](./FE-CMP-001.md)、[FE-ARCH-001](./FE-ARCH-001.md)、[FE-AGT-002](./FE-AGT-002.md)、[FE-CMP-004](./FE-CMP-004.md)、[FE-TS-002](./FE-TS-002.md)、[FE-REACT-005](./FE-REACT-005.md)、[FE-VUE-001](./FE-VUE-001.md)、[FE-A11Y-001](./FE-A11Y-001.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-CMP-002 原条款](../references/03-components-react.md#fe-cmp-002)，读到下一条规则前停止。
