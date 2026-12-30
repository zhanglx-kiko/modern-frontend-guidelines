# FE-CMP-002 · Keep components focused with unidirectional data flow contracts

**执行摘要** 保持组件单一职责与单向数据流契约。

> v1.0.1 · 【推荐】 · Design components around a single clear responsibility with explicit unidirectional input/output contracts, and never mutate parent-owned props in place. Reusing existing base components is governed by FE-AGT-002.

**适用** 宿主 browser/universal；阶段 authoring/ssr/client-runtime/test；语言 typescript/javascript/html

**场景信号** 展示型基础组件与业务容器组件分层设计；组件 Props/事件契约定义与公共 API 设计

## 正文规定

1. **保持组件单一职责与清晰分层**：
   - 将**可复用展示/基础交互组件**（聚焦视觉结构、键盘无障碍与受控事件输出）与**业务容器/编排层**（负责数据请求、状态机协调、路由与权限判断）合理分离；
   - 单个组件不应同时承担网络请求、复杂数据格式化、多路表单校验、全局状态写回与多区块 DOM 拼装，当组件职责膨胀时按独立业务单元或纯辅助函数拆分。
2. **坚持单向数据流输入输出契约**：
   - 数据自上而下通过只读输入（`props` / `input()` / 构造参数）传入，变更意图自下而上通过语义化回调或显式事件（`onFilterChange`、`emit('select', id)`）交回状态所有者处理；
   - **禁止子组件直接修改父级传入的输入值或原地篡改其嵌套对象/数组字段**，确保状态变更路径唯一且可追踪。
   - **IME 组字口径（与 `FE-REACT-005`、`FE-VUE-001` 一致）**：父级不得逐键变换输入（如 trim/大写）再回写，变换放到失焦或提交时；确需外部同步时，组件跟踪组字状态，组字期间不回写输入框，组字结束后再同步最新外部值。
3. **设计公共 API 时先写两个调用点**。明确输入默认值、何时触发事件、载荷是否为快照、外部更新是否回发事件、禁用时哪些动作停止。互斥模式用带判别字段的输入类型表达，不靠多个相互矛盾的开关。

新增组件前优先复用既有基础组件、避免平行封装，见主条 `FE-AGT-002`，本条不重复规定。

## 验证方法

人工评审 · 仅人工评审

- 核查组件是否存在直接修改父级传入 props 或原地修改父级对象嵌套字段（如 props.filter.level = ...）的行为
- 核查新增展示组件是否将远程请求、路由跳转或全局存储读写耦合进底层 UI 原语，导致组件无法独立测试与复用
- 核查组件对外接口（props/inputs 与 events/callbacks）是否精简明确、语义单一，避免透传含糊的万能 config 对象

**例外** 允许按框架官方受控协议使用双向绑定语法糖。

**关联规则** [FE-CMP-001](./FE-CMP-001.md)、[FE-ARCH-001](./FE-ARCH-001.md)、[FE-AGT-002](./FE-AGT-002.md)、[FE-CMP-004](./FE-CMP-004.md)、[FE-TS-002](./FE-TS-002.md)、[FE-REACT-005](./FE-REACT-005.md)、[FE-VUE-001](./FE-VUE-001.md)、[FE-A11Y-001](./FE-A11Y-001.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-CMP-002 原条款](../references/03-components-react.md#fe-cmp-002)，读到下一条规则前停止。
