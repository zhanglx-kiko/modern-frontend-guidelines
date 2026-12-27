# FE-CMP-002 · Keep components focused with unidirectional data flow contracts and reuse existing base components

**执行摘要** 保持组件单一职责与单向数据流契约，优先复用既有基础组件。

> v1.0.0 · 【推荐】 · Design components around a single clear responsibility with explicit unidirectional input/output contracts, never mutate parent-owned props in place, and reuse existing base UI components before introducing parallel wrappers.

**适用** 宿主 browser/universal；阶段 authoring/ssr/client-runtime/test；语言 typescript/javascript/html

**场景信号** 展示型基础组件与业务容器组件分层设计；组件 Props/事件契约定义、基础组件库复用与 AI 协作新增页面模块

## 正文规定

1. **保持组件单一职责与清晰分层**：
   - 将**可复用展示/基础交互组件**（聚焦视觉结构、键盘无障碍与受控事件输出）与**业务容器/编排层**（负责数据请求、状态机协调、路由与权限判断）合理分离；
   - 单个组件不应同时承担网络请求、复杂数据格式化、多路表单校验、全局状态写回与多区块 DOM 拼装，当组件职责膨胀时按独立业务单元或纯辅助函数拆分。
2. **坚持单向数据流输入输出契约**：
   - 数据自上而下通过只读输入（`props` / `input()` / 构造参数）传入，变更意图自下而上通过语义化回调或显式事件（`onFilterChange`、`emit('select', id)`）交回状态所有者处理；
   - **禁止子组件直接修改父级传入的输入值或原地篡改其嵌套对象/数组字段**，确保状态变更路径唯一且可追踪。
3. **优先复用既有基础组件，避免平行封装**：
   - 在编写新页面、表单或弹层前（尤其是 AI 协同编码时，联动 `FE-AGT-002`），必须先检索当前仓库已有的基础 UI 组件与设计系统原语并优先复用；
   - 严禁在未核对现有组件的前提下复制一份仅改了类名或颜色的平行封装（如并存 `SearchInput`、`NewSearchInput`、`CustomSearchBox`）。
4. **设计公共 API 时先写两个调用点**。明确输入默认值、何时触发事件、载荷是否为快照、外部更新是否回发事件、禁用时哪些动作停止。互斥模式用带判别字段的输入类型表达，不靠多个相互矛盾的开关。

**用一个真实任务决定复用范围。** 接到“给详情页加删除确认”时，先找列表页已有弹窗，核对标题关联、危险动作、等待中防重、失败保留和关闭还焦。只差按钮文字时传入文案。需要不同权限或批量部分成功时，把业务分支放在调用方。

## 验证方法

人工评审 · 仅人工评审

- 核查组件是否存在直接修改父级传入 props 或原地修改父级对象嵌套字段（如 props.filter.level = ...）的行为
- 核查新增展示组件是否将远程请求、路由跳转或全局存储读写耦合进底层 UI 原语，导致组件无法独立测试与复用
- 核查新增按钮、输入框、筛选条、空态卡片或弹窗前，是否已检索仓库既有基础组件并优先复用，避免平行封装相似组件

**例外** 允许按框架官方受控协议使用双向绑定语法糖；既有基础组件确因无障碍、安全或交互差异无法满足需求时，允许经说明后新建专用组件。

**关联规则** [FE-CMP-001](./FE-CMP-001.md)、[FE-ARCH-001](./FE-ARCH-001.md)、[FE-AGT-002](./FE-AGT-002.md)、[FE-CMP-004](./FE-CMP-004.md)、[FE-TS-002](./FE-TS-002.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-CMP-002 原条款](../references/03-components-react.md#fe-cmp-002)，读到下一条规则前停止。
