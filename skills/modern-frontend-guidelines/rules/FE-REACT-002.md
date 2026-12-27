# FE-REACT-002 · Follow the Rules of Hooks and distinguish the React 19 use() conditional exception

**执行摘要** 遵守 React Hooks 调用位置规则并准确区分 React 19 use() 例外。

> v1.0.0 · 【强制】 · Call traditional React Hooks only at the top level of React function components or custom Hooks, while accurately distinguishing React 19 use(Promise | Context) which may be called inside conditionals and loops.

**适用** 宿主 browser/node/universal；阶段 authoring/ssr/hydration/client-runtime；语言 typescript/javascript (TypeScript 6.0 / ES2022+)；框架 React 19.x

**场景信号** React 函数组件与自定义 Hook 中的状态、引用与副作用 Hook 编排；React 19 中使用 use(Promise | Context) 进行条件化资源或上下文读取

## 正文规定

1. **传统 Hooks 必须仅在顶层无条件调用**：在 React 函数组件或自定义 Hook 中调用 `useState`、`useEffect`、`useMemo`、`useCallback`、`useRef`、`useContext` 及任意自定义 `use*` Hook 时，**必须保证它们位于函数顶层、在所有早退 `return` 之前**，严禁置于 `if` 条件分支、`for`/`while`/`.map()` 循环、`try/catch/finally` 代码块或嵌套回调中。
2. **仅从 React 函数调用 Hooks**：不得在普通 JavaScript 工具函数、类组件方法、事件处理回调或 `useMemo`/`useEffect` 回调体内调用 Hooks。
3. **准确区分 React 19 `use()` API 的条件调用例外**：
   - React 19 提供的 `use(Promise | Context)` 允许在 `if` 条件分支、早退 `return` 之后以及循环内部调用，可用于按需读取 `Context` 或解包来自服务端/缓存层的 `Promise`；
   - `use()` **仍然必须**在 React 函数组件或自定义 Hook 内部调用，不得在事件处理器或普通模块函数中调用；
   - 不得以 `use()` 的条件调用特性为借口，把传统 Hook（例如 `useContext`、`useState` 或内部调用了传统 Hook 的自定义 Hook）放入条件或循环中；
   - 当 `use()` 读取 `Promise` 时，外层必须有 `<Suspense>` 承接挂起；Promise 可能拒绝时还必须有 Error Boundary 承接失败。不得在客户端渲染函数内每次无缓存地重新 `new Promise` / `fetch()` 后直接传给 `use()`。
   - **禁止把 `use()` 包在 `try/catch/finally` 里**：挂起与拒绝靠外层边界处理，预期拒绝应在资源层先转换为可展示的业务结果。
4. **保持规范命名**：自定义 Hook 必须以 `use` 加大写字母命名（如 `useRuleFilter`）；内部不调用任何 Hook 或 `use()` 的纯工具函数不得以 `use` 开头命名。

## 验证方法

静态检查 + 浏览器测试 + 人工评审（eslint-plugin-react-hooks `react-hooks/rules-of-hooks`） · 部分自动覆盖（需辅以测试/人工评审）

- 核对所有传统 Hook（useState/useEffect/useMemo/useRef/useContext 及自定义 use\* Hook）是否均位于组件或自定义 Hook 顶层，未出现在 if/else、早退 return 之后、循环、try/catch 或事件回调中
- 核对使用 React 19 use(resource) 时，是否仍位于 React 函数组件或自定义 Hook 内部，且未误将传统 Hook 一并放入条件分支
- 核对向 use(promise) 传入的 Promise 是否在渲染外部创建或缓存，外层具备 &lt;Suspense&gt;（Promise 可能拒绝时另有 Error Boundary），且 use() 未被包在 try/catch/finally 中

**例外** 传统 Hooks 的顶层无条件调用不允许例外；唯一官方条件/循环调用例外是 React 19 内置 use(Promise | Context) API，且其仍须在组件或自定义 Hook 内调用。

**关联规则** [FE-REACT-001](./FE-REACT-001.md)、[FE-REACT-003](./FE-REACT-003.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-REACT-002 原条款](../references/03-components-react.md#fe-react-002)，读到下一条规则前停止。
