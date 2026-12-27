# FE-REACT-003 · Use useEffect only to synchronize with external systems with exhaustive dependencies and cleanup

**执行摘要** 仅在同步外部系统时使用 useEffect 并声明完整依赖与清理函数。

> v0.1.0 · 【推荐】 · Use effects for external synchronization, derive values during render and submit writes from event handlers. Isolate detail state by record, declare all reactive dependencies and clean up pending work.

**适用** 宿主 browser/universal；阶段 authoring/client-runtime；语言 typescript/javascript (TypeScript 6.0 / ES2022+)；框架 React 19.x

**场景信号** 订阅浏览器 DOM 事件、定时器、WebSocket 与第三方非 React 组件实例；根据 Props/State 变化同步拉取外部数据并在卸载或切换时清理

## 正文规定

1. **严格限定 `useEffect` 的使用动机**：仅当组件需要与 React 之外的**外部系统**保持同步时（例如浏览器全局事件、定时器、WebSocket、`IntersectionObserver`、第三方非 React DOM 组件、基于当前展示参数的网络订阅或拉取），才应编写 `useEffect`。
2. **禁止用 `useEffect` 替代纯派生计算或事件响应**：
   - 可由现有 `props` 与 `state` 直接推导的值，应在渲染期间直接计算（开销显著时使用 `useMemo`），不得额外维护一份冗余 `state` 再用 `useEffect` 同步写入；
   - 由用户点击、提交等显式交互引发的动作应写在对应事件处理函数中，不得通过“事件里改一个状态 -> `useEffect` 里监听它去发请求”绕远路；
   - 切换目标实体需要重置子表单状态时，优先通过变更子组件 `key` 重置实例，而非在 `useEffect` 中批量手动重置字段。
3. **声明完整、诚实的依赖数组**：Effect 体内读取的所有响应式值（`props`、`state` 以及组件体内派生的变量和函数）都**必须**如实列入依赖数组。禁止通过 `eslint-disable` 屏蔽 `react-hooks/exhaustive-deps` 来“让它只在挂载时运行一次”；若依赖触发了预期外的重跑，应通过函数式更新 `setState((prev) => ...)`、将常量或纯函数移出组件、或在 Effect 内部声明局部函数等方式重构代码。
4. **始终返回对称清理函数**：凡是注册监听器、定时器、观察者、第三方实例或发起异步请求的 `useEffect`，都必须返回清理函数（`return () => { ... }`）撤销注册或通过 `AbortController` 与局部 `cancelled` 标志阻断过期响应写回（协同遵守 `FE-ASYNC-001` 与 `FE-PERF-003`）。

## 验证方法

静态检查 + 浏览器测试 + 人工评审（eslint-plugin-react-hooks `react-hooks/exhaustive-deps`） · 部分自动覆盖（需辅以测试/人工评审）

- 核对每个 useEffect 是否确实在同步外部系统；凡是在 Effect 内仅根据 props/state 调用 setState 生成派生值的代码，应改为渲染期直接计算或以 key 重置子树
- 核对依赖数组是否完整包含 Effect 体内读取的所有响应式值，严禁使用 eslint-disable 注释跳过 react-hooks/exhaustive-deps
- 核对监听、定时器、第三方实例与异步请求类 Effect 是否均返回对称清理函数（含 AbortController 或局部 ignore 过期保护标志）

**例外** 在已有成熟数据请求框架或明确需要与外部命令式库桥接时，可将 Effect 封装在专用自定义 Hook 或数据层，但仍须遵守完整依赖与对称清理原则。

**关联规则** [FE-CMP-001](./FE-CMP-001.md)、[FE-ASYNC-001](./FE-ASYNC-001.md)、[FE-PERF-003](./FE-PERF-003.md)、[FE-REACT-001](./FE-REACT-001.md)、[FE-SSR-001](./FE-SSR-001.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-REACT-003 原条款](../references/03-components-react.md#fe-react-003)，读到下一条规则前停止。
