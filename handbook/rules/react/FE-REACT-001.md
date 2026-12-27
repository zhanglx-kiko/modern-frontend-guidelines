---
id: FE-REACT-001
titleZh: 保持 React 组件与自定义 Hook 渲染纯度
titleEn: Keep React components and custom Hooks pure during rendering
summaryEn: 'Keep React function components and custom Hooks idempotent and side-effect free during render: never mutate props, state, or external variables in place, and move external side effects to event handlers or Effects.'
level: 强制
chapter: '07'
domain: REACT
status: active
introducedIn: '0.1.0'
scope:
  hosts:
    - browser
    - node
    - universal
  phases:
    - authoring
    - ssr
    - hydration
    - client-runtime
  languages:
    - typescript
    - javascript
  languageVersion: TypeScript 6.0 / ES2022+
  frameworks:
    - name: React
      version: '19.x'
  metaFrameworks: []
  scenarios:
    - React 函数组件渲染逻辑与派生值计算
    - 自定义 Hook（use*）参数转换、派生封装与渲染期逻辑
sources:
  - key: react-rules-purity
    basis: 'React 19 官方 Rules of React 明确要求组件与自定义 Hook 在渲染期间必须保持幂等与纯净，不可直接修改 props、state、已有外部对象或执行外部副作用。'
    boundary: '本条属于 React 渲染模型与并发调度契约，不冒充 ECMAScript 语言标准；仅约束 React 组件与自定义 Hook，不影响普通非 React 业务函数。'
verification:
  methods:
    - static
    - browser
    - manual
  coverage: partial
  coverageSummary: 'eslint-plugin-react-hooks 7.1.1 渲染纯度五键（purity/immutability/globals/set-state-in-render/static-components，均为 error）覆盖 react-tsx 与夹具；Chromium 用冻结输入执行正例核对排序、切换与焦点标记。条件式渲染期调整 state（React 官方允许形态）规则放行；ref 读写、StrictMode 双渲染一致性等其余副作用仍靠浏览器测试与评审。'
  checkers:
    - tool: eslint-plugin-react-hooks
      ruleKey: react-hooks/purity
      configRef: eslint.config.mjs
      optionsSummary: "'error'（覆盖 fixtures/lint/**/*.tsx 与 examples/react-next/src/**/*.tsx）"
      severity: error
      requireTypeInfo: false
      targetScopes:
        - react-tsx
      targetPaths:
        - examples/react-next/src/components/RuleChecklistClient.tsx
    - tool: eslint-plugin-react-hooks
      ruleKey: react-hooks/immutability
      configRef: eslint.config.mjs
      optionsSummary: "'error'（覆盖 fixtures/lint/**/*.tsx 与 examples/react-next/src/**/*.tsx）"
      severity: error
      requireTypeInfo: false
      targetScopes:
        - react-tsx
      targetPaths:
        - examples/react-next/src/components/RuleChecklistClient.tsx
    - tool: eslint-plugin-react-hooks
      ruleKey: react-hooks/globals
      configRef: eslint.config.mjs
      optionsSummary: "'error'（覆盖 fixtures/lint/**/*.tsx 与 examples/react-next/src/**/*.tsx）"
      severity: error
      requireTypeInfo: false
      targetScopes:
        - react-tsx
      targetPaths:
        - examples/react-next/src/components/RuleChecklistClient.tsx
    - tool: eslint-plugin-react-hooks
      ruleKey: react-hooks/set-state-in-render
      configRef: eslint.config.mjs
      optionsSummary: "'error'（覆盖 fixtures/lint/**/*.tsx 与 examples/react-next/src/**/*.tsx）"
      severity: error
      requireTypeInfo: false
      targetScopes:
        - react-tsx
      targetPaths:
        - examples/react-next/src/components/RuleChecklistClient.tsx
    - tool: eslint-plugin-react-hooks
      ruleKey: react-hooks/static-components
      configRef: eslint.config.mjs
      optionsSummary: "'error'（覆盖 fixtures/lint/**/*.tsx 与 examples/react-next/src/**/*.tsx）"
      severity: error
      requireTypeInfo: false
      targetScopes:
        - react-tsx
      targetPaths:
        - examples/react-next/src/components/RuleChecklistClient.tsx
  fixtures:
    - fixtures/lint/compliant/fe-react-001-purity.tsx
    - fixtures/lint/violations/fe-react-001-purity.tsx
    - fixtures/lint/compliant/fe-react-001-immutability.tsx
    - fixtures/lint/violations/fe-react-001-immutability.tsx
    - fixtures/lint/compliant/fe-react-001-globals.tsx
    - fixtures/lint/violations/fe-react-001-globals.tsx
    - fixtures/lint/compliant/fe-react-001-set-state-in-render.tsx
    - fixtures/lint/violations/fe-react-001-set-state-in-render.tsx
    - fixtures/lint/compliant/fe-react-001-static-components.tsx
    - fixtures/lint/violations/fe-react-001-static-components.tsx
  tests:
    - tests/e2e/business-examples.spec.ts
    - scripts/verify-fixtures.mjs
  manualReviewPoints:
    - '核对组件函数体与自定义 Hook 顶层是否对 props、state 数组或对象调用 sort/reverse/splice/push 或直接属性赋值'
    - '核对渲染期间是否存在网络请求、DOM 读写、document.title 变更、定时器注册或模块级可变变量自增等外部副作用'
    - '核对渲染期间是否调用 Date.now()/Math.random() 等非确定输入决定输出（幂等要求），此类值应由 props 传入或在事件/Effect 中取得'
    - '核对是否在渲染期间读取或写入 ref.current 作为界面输出依据，导致并发中断重启或 StrictMode 双重渲染时输出不一致'
    - '核对开发环境下开启 <StrictMode> 时，同一批输入渲染两次是否得到完全一致的界面输出与状态'
exceptions:
  allowed: true
  summary: '允许对本次渲染内新建局部变量执行局部变更（local mutation）以及幂等的只读惰性 Ref 初始化，但仍不得影响已有外部状态或破坏渲染幂等性。'
  conditions:
    - '在本次渲染函数体内新建的数组、Map 或对象，在尚未返回或暴露给外部前执行 push/set 等局部组装（local mutation）属于合法纯净写法'
    - '使用 ref.current 做一次性的昂贵纯对象惰性初始化（如 if (ref.current === null) ref.current = createFormatter()）时，须确保不依赖且不改变本次渲染视觉输出'
  approvalAndVerification: '涉及惰性 Ref 初始化或性能优化的例外须在代码评审中核验幂等性，并在 React StrictMode 下通过组件行为测试确认双重渲染无错位或重复副作用。'
relatedRules:
  - FE-CMP-001
  - FE-CSS-006
  - FE-A11Y-006
  - FE-REACT-002
  - FE-REACT-003
  - FE-REACT-007
  - FE-SSR-002
keywords:
  zh:
    - React渲染纯度
    - 幂等渲染
    - 不可变Props
    - 不可变State
    - 渲染副作用
    - StrictMode
  en:
    - react render purity
    - idempotent render
    - immutable props
    - immutable state
    - side effects in render
    - local mutation
---

## 正文规定

1. **渲染必须幂等（Idempotent）**：对于相同的 `props`、`state` 与 `context` 输入，React 函数组件与自定义 Hook 每次执行渲染都**必须返回等价的结果**，不得依赖随调用次数飘移的隐藏可变状态。
2. **禁止在渲染期间直接修改既有数据**：
   - 禁止原地修改传入的 `props` 对象或数组（如 `props.items.sort()`、`props.filter.keyword = ''`）；
   - 禁止直接修改当前 `state` 对象或嵌套字段后再传给 `setState`，必须构造新的不可变引用；
   - 禁止在 JSX 元素创建后继续修改其 `props` 对象，也不得修改已传递给自定义 Hook 的外部对象参数。
3. **禁止在渲染期间执行外部副作用**：不得在组件函数体或自定义 Hook 顶层直接发起网络请求、修改真实 DOM、`document.title`、写入 `localStorage`、注册定时器或修改模块级可变变量。用户触发的写入放到事件处理器，持续同步外部系统时使用带适当清理的 Effect。由框架管理的服务端只读加载遵循 `FE-SSR-002`，不要把服务端读取误迁到客户端 Effect。
4. **禁止在渲染期间以 `ref.current` 驱动渲染输出**：`ref` 是脱离 React 渲染数据流的逃生舱，渲染函数体不得读取或改写会影响 JSX 输出的 `ref.current` 值；唯一例外是惰性初始化（官方口径：渲染期间不要读写 `ref.current`，初始化除外）——判空读后赋一次昂贵纯对象，初始化完成后本次渲染可用它做格式化等纯计算，但不得把其可变内部状态当作渲染输入、更不得跨渲染改写它来改变输出（见例外）。

## 原因与典型错误后果

React 19 的并发渲染、Transitions 中断重启、Suspense 挂起恢复、开发态 `<StrictMode>` 双重调用以及 React Compiler 自动记忆化优化，全部建立在“渲染函数是纯函数”这一前提之上。

一旦在渲染期间直接修改外部对象或触发副作用，会引发以下高隐蔽性缺陷：

- **StrictMode 或并发重绘下状态错乱**：渲染函数被执行两次时，原地 `push` 会导致列表项翻倍，模块级计数器自增会导致序号跳变；
- **界面不更新或局部失真**：原地修改 `state` 数组再调用 `setItems(items)`，由于对象引用未变，React 可能先渲染一次该组件再因 `Object.is` 相等而 bail out，界面可能不更新、也可能只更新一部分；
- **SSR 与水合错配**：在渲染体中直接读取可变全局变量或执行副作用，极易造成服务端 HTML 与客户端首屏水合输出不一致，甚至在服务端并发请求间发生状态串扰。

## 正例

按钮的 `aria-pressed` 和可见的“已选”都取自 `isSelected`。标记只重复状态，向辅助技术隐藏它，按钮名称就不会随选择变化。焦点移开后仍能辨认选中项。

```tsx
import { useState } from 'react';

export interface RuleSummary {
  readonly id: string;
  readonly title: string;
  readonly priority: number;
}

interface RuleListProps {
  readonly items: readonly RuleSummary[];
  readonly activeCategory: string;
}

export function RuleList({ items, activeCategory }: RuleListProps) {
  const [selectedIds, setSelectedIds] = useState<readonly string[]>([]);

  // 合法：基于不可变副本排序，不修改 props.items 原数组
  const sortedItems = [...items].sort((a, b) => a.priority - b.priority);

  // 合法：local mutation 仅修改本次渲染新建的局部 Map
  const badgeById = new Map<string, string>();
  for (const item of sortedItems) {
    badgeById.set(item.id, `${activeCategory}:${item.priority}`);
  }

  // 合法：在事件处理器中以不可变方式更新 state
  function handleToggleSelect(ruleId: string): void {
    setSelectedIds((prev) =>
      prev.includes(ruleId) ? prev.filter((id) => id !== ruleId) : [...prev, ruleId]
    );
  }

  return (
    <ul>
      {sortedItems.map((item) => {
        const isSelected = selectedIds.includes(item.id);
        return (
          <li key={item.id}>
            <button
              type="button"
              aria-pressed={isSelected}
              onClick={() => handleToggleSelect(item.id)}
            >
              {item.title} ({badgeById.get(item.id)})
              {isSelected && <span aria-hidden="true"> 已选</span>}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
```

## 反例

```tsx
import { useRef, useState } from 'react';

interface MutableRule {
  id: string;
  title: string;
  priority: number;
}

let renderSequence = 0;

export function ImpureRuleList({ items }: { items: MutableRule[] }) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const renderCountRef = useRef(0);

  // 违规一：原地修改 props.items，破坏调用方数据且在并发/StrictMode 下产生不可预期排序
  items.sort((a, b) => a.priority - b.priority);

  // 违规二：在渲染期间修改模块级变量并作为展示输出，破坏渲染幂等性
  renderSequence += 1;

  // 违规三：在渲染期间读写 ref.current 参与界面输出
  renderCountRef.current += 1;

  // 违规四：在渲染期间直接修改外部 DOM 属性（副作用应移入 useEffect）
  document.title = `规则总数：${items.length}`; // SSR 下 document 不存在，会直接抛错，不只是副作用

  function handleSelectBroken(ruleId: string): void {
    // 违规五：原地修改现有 state 数组并传入同一引用，React 可能 bail out、界面不更新
    selectedIds.push(ruleId);
    setSelectedIds(selectedIds);
  }

  return (
    <section>
      <p>
        批次 {renderSequence} / 渲染 {renderCountRef.current}
      </p>
      {items.map((item) => (
        <button key={item.id} type="button" onClick={() => handleSelectBroken(item.id)}>
          {item.title}
        </button>
      ))}
    </section>
  );
}
```

## 例外与不适用条件

- **局部对象组装（Local Mutation）合法**：在本次渲染调用内部新创建的数组、对象或 `Map`/`Set`，在尚未传递出去之前对其调用 `.push()`、`.set()` 不会影响任何外部状态，属于完全合规的纯渲染实现。
- **一次性惰性 Ref 初始化**：若某纯工具对象（如 formatter）构造开销极高且不能在模块顶层创建，允许在渲染期间执行幂等的 `if (ref.current === null) { ref.current = createInstance(); }`，初始化后本次渲染即可用它格式化输出；边界是不得把该对象的可变内部状态当作渲染输入，也不得在后续渲染中改写它来改变输出。
- **作用域边界**：本条仅适用于 React 组件与自定义 Hook；非 React 领域算法内部为性能执行的受控局部原地修改不受本条限制。

## 检查方式与覆盖边界

- `tests/e2e/business-examples.spec.ts` 用 `examples/react-next/` 锁定的 React 执行正例。冻结输入后核对排序，按空格选中、移开焦点、按回车取消，确认名称稳定、按下状态和可见标记同步。这项测试只能发现本例路径上的问题。
- **下游工程补充手段与覆盖边界**：下游 React 19 工程应在开发态启用 `<StrictMode>` 主动暴露双重渲染下的非幂等缺陷，并可按需接入 React Compiler / `eslint-plugin-react-hooks` 的纯度相关规则做静态辅助。本仓已登记 `eslint-plugin-react-hooks` 7.1.1 纯度五键（`purity`/`immutability`/`globals`/`set-state-in-render`/`static-components`，均为 `error`）与成对夹具，覆盖标 `partial`；条件式渲染期调整 state（React 官方允许形态）规则放行。静态分析也难以识别跨多层辅助函数间接修改入参或深层对象引用的行为，仍需结合不可变类型约束（`readonly`）、单元测试与人工评审兜底。
