# FE-REACT-002 · Follow the Rules of Hooks and distinguish the React 19 use() conditional exception

**执行摘要** 遵守 React Hooks 调用位置规则并准确区分 React 19 use() 例外。

> v1.0.0 · 【强制】 · Call traditional React Hooks only at the top level of React function components or custom Hooks, while accurately distinguishing React 19 use(Promise | Context) which may be called inside conditionals and loops.

**适用** 宿主 browser/node/universal；阶段 authoring/ssr/hydration/client-runtime；语言 typescript/javascript (TypeScript 6.0 / ES2022+)；框架 React 19.x

**场景信号** React 函数组件与自定义 Hook 中的状态、引用与副作用 Hook 编排；React 19 中使用 use(Promise | Context) 进行条件化资源或上下文读取

**必读正文** 原条款另有列表要求。执行或审核前必须提取[FE-REACT-002 原条款](../references/03-components-react.md#fe-react-002)的「正文规定」，逐项核对。请在 Skill 根目录运行 `node scripts/lookup.mjs --spec FE-REACT-002`。

## 验证方法

静态检查 + 浏览器测试 + 人工评审（eslint-plugin-react-hooks `react-hooks/rules-of-hooks`） · 部分自动覆盖（需辅以测试/人工评审）

- 核对所有传统 Hook（useState/useEffect/useMemo/useRef/useContext 及自定义 use\* Hook）是否均位于组件或自定义 Hook 顶层，未出现在 if/else、早退 return 之后、循环、try/catch 或事件回调中
- 核对使用 React 19 use(resource) 时，是否仍位于 React 函数组件或自定义 Hook 内部，且未误将传统 Hook 一并放入条件分支
- 核对向 use(promise) 传入的 Promise 是否在渲染外部创建或缓存，外层具备 &lt;Suspense&gt;（Promise 可能拒绝时另有 Error Boundary），且 use() 未被包在 try/catch/finally 中

**例外** 传统 Hooks 的顶层无条件调用不允许例外；唯一官方条件/循环调用例外是 React 19 内置 use(Promise | Context) API，且其仍须在组件或自定义 Hook 内调用。

**关联规则** [FE-REACT-001](./FE-REACT-001.md)、[FE-REACT-003](./FE-REACT-003.md)、[FE-REACT-007](./FE-REACT-007.md)、[FE-TS-001](./FE-TS-001.md)

按手册自动生成。例外或证据只查同一条款，读到下一条规则前停止。
