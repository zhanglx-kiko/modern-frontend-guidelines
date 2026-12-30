# FE-REACT-003 · Use useEffect only to synchronize with external systems, not for derived values or event responses

**执行摘要** 仅在同步外部系统时使用 useEffect，不用它替代派生计算或事件响应。

> v1.0.1 · 【推荐】 · Use effects for external synchronization, derive values during render and submit writes from event handlers. Isolate detail state by record with key. Exhaustive dependencies and cleanup are mandatory under FE-REACT-007.

**适用** 宿主 browser/universal；阶段 authoring/client-runtime；语言 typescript/javascript (TypeScript 6.0 / ES2022+)；框架 React 19.x

**场景信号** 订阅浏览器 DOM 事件、定时器、WebSocket 与第三方非 React 组件实例；根据 Props/State 变化同步拉取外部数据并在卸载或切换时清理

## 正文规定

本条为【推荐】级：Effect 动机限定（只同步外部系统）按场景取舍但须能说明理由。清理函数与依赖数组完整性是强制级，见 `FE-REACT-007`，不在本条取舍范围内。

1. **严格限定 `useEffect` 的使用动机**：仅当组件需要与 React 之外的**外部系统**保持同步时（例如浏览器全局事件、定时器、WebSocket、`IntersectionObserver`、第三方非 React DOM 组件、基于当前展示参数的网络订阅或拉取），才应编写 `useEffect`。
2. **禁止用 `useEffect` 替代纯派生计算或事件响应**：
   - 可由现有 `props` 与 `state` 直接推导的值，应在渲染期间直接计算（开销显著时使用 `useMemo`），不得额外维护一份冗余 `state` 再用 `useEffect` 同步写入；
   - 由用户点击、提交等显式交互引发的动作应写在对应事件处理函数中，不得通过“事件里改一个状态 -> `useEffect` 里监听它去发请求”绕远路；
   - 切换目标实体需要重置子表单状态时，优先通过变更子组件 `key` 重置实例，而非在 `useEffect` 中批量手动重置字段。

## 验证方法

静态检查 + 人工评审（eslint-plugin-react-hooks `react-hooks/no-deriving-state-in-effects`） · 部分自动覆盖（需辅以测试/人工评审）

- 核对每个 useEffect 是否确实在同步外部系统；凡是在 Effect 内仅根据 props/state 调用 setState 生成派生值的代码，应改为渲染期直接计算或以 key 重置子树

**例外** 在已有成熟数据请求框架或明确需要与外部命令式库桥接时，可将 Effect 封装在专用自定义 Hook 或数据层；依赖与清理仍须遵守 FE-REACT-007。

**关联规则** [FE-CMP-005](./FE-CMP-005.md)、[FE-CMP-001](./FE-CMP-001.md)、[FE-ASYNC-001](./FE-ASYNC-001.md)、[FE-PERF-003](./FE-PERF-003.md)、[FE-REACT-001](./FE-REACT-001.md)、[FE-SSR-001](./FE-SSR-001.md)、[FE-REACT-007](./FE-REACT-007.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-REACT-003 原条款](../references/03-components-react.md#fe-react-003)，读到下一条规则前停止。
