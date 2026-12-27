# FE-REACT-003 · Use useEffect only to synchronize with external systems with exhaustive dependencies and cleanup

**执行摘要** 仅在同步外部系统时使用 useEffect 并声明完整依赖与清理函数。

> v1.0.0 · 【推荐】 · Use effects for external synchronization, derive values during render and submit writes from event handlers. Isolate detail state by record, declare all reactive dependencies and clean up pending work.

**适用** 宿主 browser/universal；阶段 authoring/client-runtime；语言 typescript/javascript (TypeScript 6.0 / ES2022+)；框架 React 19.x

**场景信号** 订阅浏览器 DOM 事件、定时器、WebSocket 与第三方非 React 组件实例；根据 Props/State 变化同步拉取外部数据并在卸载或切换时清理

**摘录未收全** 以上内容只是执行要求摘录。判断偏离、例外或适用边界时，请打开[FE-REACT-003 原条款](../references/03-components-react.md#fe-react-003)，不要仅凭本卡摘录作出结论。

## 执行要求摘录

本条为【推荐】级：其中清理函数与依赖数组完整性是硬性子项（缺失即泄漏/陈旧闭包），Effect 动机限定（只同步外部系统）为建议子项，按场景取舍但须能说明理由。

## 验证方法

静态检查 + 浏览器测试 + 人工评审（eslint-plugin-react-hooks `react-hooks/exhaustive-deps`） · 部分自动覆盖（需辅以测试/人工评审）

- 核对每个 useEffect 是否确实在同步外部系统；凡是在 Effect 内仅根据 props/state 调用 setState 生成派生值的代码，应改为渲染期直接计算或以 key 重置子树
- 核对依赖数组是否完整包含 Effect 体内读取的所有响应式值（抽为 useEffectEvent 的非响应式逻辑除外，且 Effect Event 本身不得列入依赖），严禁使用 eslint-disable 注释跳过 react-hooks/exhaustive-deps
- 核对监听、定时器、第三方实例与异步请求类 Effect 是否均返回对称清理函数（含 AbortController 或局部 ignore 过期保护标志）

**例外** 在已有成熟数据请求框架或明确需要与外部命令式库桥接时，可将 Effect 封装在专用自定义 Hook 或数据层，但仍须遵守完整依赖与对称清理原则。

**关联规则** [FE-CMP-005](./FE-CMP-005.md)、[FE-CMP-001](./FE-CMP-001.md)、[FE-ASYNC-001](./FE-ASYNC-001.md)、[FE-PERF-003](./FE-PERF-003.md)、[FE-REACT-001](./FE-REACT-001.md)、[FE-SSR-001](./FE-SSR-001.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-REACT-003 原条款](../references/03-components-react.md#fe-react-003)，读到下一条规则前停止。
