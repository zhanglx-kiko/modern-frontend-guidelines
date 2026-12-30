# FE-REACT-007 · Declare exhaustive useEffect dependencies and return symmetric cleanup

**执行摘要** useEffect 必须声明完整依赖并返回对称清理函数。

> v1.0.1 · 【强制】 · Declare all reactive dependencies an effect reads and clean up listeners, timers, subscriptions and pending requests symmetrically, so stale closures and leaks cannot survive unmount or parameter changes.

**适用** 宿主 browser/universal；阶段 authoring/client-runtime；语言 typescript/javascript (TypeScript 6.0 / ES2022+)；框架 React 19.x

**场景信号** 订阅浏览器 DOM 事件、定时器、WebSocket 与第三方非 React 组件实例；根据 Props/State 变化同步拉取外部数据并在卸载或切换时清理

## 正文规定

本条为【强制】级：清理函数与依赖数组完整性缺失即泄漏/陈旧闭包，不是取舍项。Effect 该不该写（动机限定）见推荐级 `FE-REACT-003`；决定写了，就必须满足本条。

1. **声明完整、诚实的依赖数组**：Effect 体内读取的所有响应式值（`props`、`state` 以及组件体内派生的变量和函数）都**必须**如实列入依赖数组。禁止通过 `eslint-disable` 屏蔽 `react-hooks/exhaustive-deps` 来“让它只在挂载时运行一次”；若依赖触发了预期外的重跑，应通过函数式更新 `setState((prev) => ...)`、将常量或纯函数移出组件、在 Effect 内部声明局部函数等方式重构代码。只读最新值、不应触发重订阅的非响应式逻辑，React 19.2+ 应抽为 `useEffectEvent`（Effect Event）：它在 Effect 触发时读取最新 `props`/`state`，本身不具响应式、**不得列入依赖数组**，也只能从 Effect 内部调用，不得在渲染期或事件处理器里调用、不得传给其他组件或 Hook；低于 19.2 的版本没有这个 API，仍按全列依赖处理。接入时确认 `eslint-plugin-react-hooks` 版本能识别 Effect Event 不进依赖，避免 lint 反过来要求补上。
2. **始终返回对称清理函数**：凡是注册监听器、定时器、观察者、第三方实例或发起异步请求的 `useEffect`，都必须返回清理函数（`return () => { ... }`）撤销注册或通过 `AbortController` 或等价的过期保护（如局部 `cancelled` 标志）阻断过期响应写回——两者满足其一即可，请求类优先 `AbortController`，不可取消的任务用代次/标志兜底（协同遵守 `FE-ASYNC-001` 与 `FE-PERF-003`）。

## 验证方法

静态检查 + 浏览器测试 + 人工评审（eslint-plugin-react-hooks `react-hooks/exhaustive-deps`） · 部分自动覆盖（需辅以测试/人工评审）

- 核对依赖数组是否完整包含 Effect 体内读取的所有响应式值（抽为 useEffectEvent 的非响应式逻辑除外，且 Effect Event 本身不得列入依赖），严禁使用 eslint-disable 注释跳过 react-hooks/exhaustive-deps
- 核对监听、定时器、第三方实例与异步请求类 Effect 是否均返回对称清理函数（含 AbortController 或局部 ignore 过期保护标志）
- 核对在 React StrictMode 下挂载 -&gt; 清理 -&gt; 重挂载循环中，不会出现重复监听器、泄露定时器或过期响应覆盖新状态

**例外** 在已有成熟数据请求框架或明确需要与外部命令式库桥接时，可将 Effect 封装在专用自定义 Hook 或数据层，但仍须遵守完整依赖与对称清理原则。

**关联规则** [FE-REACT-003](./FE-REACT-003.md)、[FE-ASYNC-001](./FE-ASYNC-001.md)、[FE-PERF-003](./FE-PERF-003.md)、[FE-REACT-001](./FE-REACT-001.md)、[FE-REACT-002](./FE-REACT-002.md)、[FE-SSR-008](./FE-SSR-008.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-REACT-007 原条款](../references/03-components-react.md#fe-react-007)，读到下一条规则前停止。
