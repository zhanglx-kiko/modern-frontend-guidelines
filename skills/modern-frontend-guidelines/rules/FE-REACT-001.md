# FE-REACT-001 · Keep React components and custom Hooks pure during rendering

**执行摘要** 保持 React 组件与自定义 Hook 渲染纯度。

> v1.0.1 · 【强制】 · Keep React function components and custom Hooks idempotent and side-effect free during render: never mutate props, state, or external variables in place, and move external side effects to event handlers or Effects.

**适用** 宿主 browser/node/universal；阶段 authoring/ssr/hydration/client-runtime；语言 typescript/javascript (TypeScript 6.0 / ES2022+)；框架 React 19.x

**场景信号** React 函数组件渲染逻辑与派生值计算；自定义 Hook（use\*）参数转换、派生封装与渲染期逻辑

## 正文规定

1. **渲染必须幂等（Idempotent）**：对于相同的 `props`、`state` 与 `context` 输入，React 函数组件与自定义 Hook 每次执行渲染都**必须返回等价的结果**，不得依赖随调用次数飘移的隐藏可变状态。
2. **禁止在渲染期间直接修改既有数据**：
   - 禁止原地修改传入的 `props` 对象或数组（如 `props.items.sort()`、`props.filter.keyword = ''`）；
   - 禁止直接修改当前 `state` 对象或嵌套字段后再传给 `setState`，必须构造新的不可变引用；
   - 禁止在 JSX 元素创建后继续修改其 `props` 对象，也不得修改已传递给自定义 Hook 的外部对象参数。
3. **禁止在渲染期间执行外部副作用**：不得在组件函数体或自定义 Hook 顶层直接发起网络请求、修改真实 DOM、`document.title`、写入 `localStorage`、注册定时器或修改模块级可变变量。用户触发的写入放到事件处理器，持续同步外部系统时使用带适当清理的 Effect。由框架管理的服务端只读加载遵循 `FE-SSR-002`，不要把服务端读取误迁到客户端 Effect。
4. **禁止在渲染期间以 `ref.current` 驱动渲染输出**：`ref` 是脱离 React 渲染数据流的逃生舱，渲染函数体不得读取或改写会影响 JSX 输出的 `ref.current` 值；唯一例外是惰性初始化（官方口径：渲染期间不要读写 `ref.current`，初始化除外）——判空读后赋一次昂贵纯对象，初始化完成后本次渲染可用它做格式化等纯计算，但不得把其可变内部状态当作渲染输入、更不得跨渲染改写它来改变输出（见例外）。

## 验证方法

静态检查 + 浏览器测试 + 人工评审（eslint-plugin-react-hooks `react-hooks/purity`、eslint-plugin-react-hooks `react-hooks/immutability`、eslint-plugin-react-hooks `react-hooks/globals`、eslint-plugin-react-hooks `react-hooks/set-state-in-render`、eslint-plugin-react-hooks `react-hooks/static-components`） · 部分自动覆盖（需辅以测试/人工评审）

- 核对组件函数体与自定义 Hook 顶层是否对 props、state 数组或对象调用 sort/reverse/splice/push 或直接属性赋值
- 核对渲染期间是否存在网络请求、DOM 读写、document.title 变更、定时器注册或模块级可变变量自增等外部副作用
- 核对渲染期间是否调用 Date.now()/Math.random() 等非确定输入决定输出（幂等要求），此类值应由 props 传入或在事件/Effect 中取得

**例外** 允许对本次渲染内新建局部变量执行局部变更（local mutation）以及幂等的只读惰性 Ref 初始化，但仍不得影响已有外部状态或破坏渲染幂等性。

**关联规则** [FE-CMP-001](./FE-CMP-001.md)、[FE-CSS-006](./FE-CSS-006.md)、[FE-A11Y-006](./FE-A11Y-006.md)、[FE-REACT-002](./FE-REACT-002.md)、[FE-REACT-003](./FE-REACT-003.md)、[FE-REACT-007](./FE-REACT-007.md)、[FE-SSR-002](./FE-SSR-002.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-REACT-001 原条款](../references/03-components-react.md#fe-react-001)，读到下一条规则前停止。
