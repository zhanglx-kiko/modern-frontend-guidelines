---
id: FE-REACT-002
titleZh: 遵守 React Hooks 调用位置规则并准确区分 React 19 use() 例外
titleEn: Follow the Rules of Hooks and distinguish the React 19 use() conditional exception
summaryEn: 'Call traditional React Hooks only at the top level of React function components or custom Hooks, while accurately distinguishing React 19 use(Promise | Context) which may be called inside conditionals and loops.'
level: 强制
chapter: '07'
domain: REACT
status: active
introducedIn: '1.0.0'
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
    - React 函数组件与自定义 Hook 中的状态、引用与副作用 Hook 编排
    - React 19 中使用 use(Promise | Context) 进行条件化资源或上下文读取
sources:
  - key: react-rules-of-hooks
    basis: 'React 19 官方 Rules of Hooks 规定传统 Hook 只能在 React 函数组件或自定义 Hook 的顶层无条件调用，确保每次渲染的 Hook 调用链顺序稳定一致。'
    boundary: '适用于 React 函数组件与以 use 命名的自定义 Hook；不得套用为其他框架组合式函数（如 Vue Composables）的通用语法限制。'
  - key: react-api-use
    basis: 'React 19 官方 use API 参考明确说明 use(Promise | Context) 与传统 Hook 不同，允许在 if 条件分支、早退逻辑之后以及循环语句中调用，但仍须位于组件或自定义 Hook 内部。'
    boundary: '该条件调用例外仅适用于 React 19 内置 use() API，不放宽 useState、useEffect、useMemo、useRef、useContext 或自定义 Hook 的顶层调用约束。'
  - key: react-eslint-hooks-rules
    basis: '官方 eslint-plugin-react-hooks 7.x 的 react-hooks/rules-of-hooks 规则可对传统 Hook 调用位置和 React 19 use() 语义提供静态诊断。'
    boundary: '静态规则依赖组件与自定义 Hook 的标准命名约定（大驼峰组件名、use 前缀 Hook 名）；命名不规范或动态高阶封装可能导致误报或漏报。'
verification:
  methods:
    - static
    - browser
    - manual
  coverage: partial
  coverageSummary: '根仓 eslint.config.mjs 已接入 eslint-plugin-react-hooks 7.1.1 的 react-hooks/rules-of-hooks（error），并绑定正反例夹具与 examples/react-next/ 生产路径内存探针；React 19 use(promise) 的缓存与 Suspense/Error Boundary 边界仍须结合浏览器样板验证与人工评审把关。'
  checkers:
    - tool: eslint-plugin-react-hooks
      ruleKey: react-hooks/rules-of-hooks
      configRef: eslint.config.mjs
      optionsSummary: "'error'（覆盖 fixtures/lint/**/*.tsx 与 examples/react-next/src/**/*.tsx）"
      severity: error
      requireTypeInfo: false
      targetScopes:
        - react-tsx
      targetPaths:
        - examples/react-next/src/components/RuleChecklistClient.tsx
  fixtures:
    - fixtures/lint/compliant/fe-react-002-top-level-hooks.tsx
    - fixtures/lint/violations/fe-react-002-conditional-hook.tsx
  tests:
    - scripts/verify-fixtures.mjs
    - scripts/verify-examples.mjs
  manualReviewPoints:
    - '核对所有传统 Hook（useState/useEffect/useMemo/useRef/useContext 及自定义 use* Hook）是否均位于组件或自定义 Hook 顶层，未出现在 if/else、早退 return 之后、循环、try/catch 或事件回调中'
    - '核对使用 React 19 use(resource) 时，是否仍位于 React 函数组件或自定义 Hook 内部，且未误将传统 Hook 一并放入条件分支'
    - '核对向 use(promise) 传入的 Promise 是否在渲染外部创建或缓存，外层具备 <Suspense>（Promise 可能拒绝时另有 Error Boundary），且 use() 未被包在 try/catch/finally 中'
    - '核对不调用任何 Hook 的普通工具函数是否避免了误用 use 前缀命名，以免误导静态检查器与协作者'
exceptions:
  allowed: true
  summary: '传统 Hooks 的顶层无条件调用不允许例外；唯一官方条件/循环调用例外是 React 19 内置 use(Promise | Context) API，且其仍须在组件或自定义 Hook 内调用。'
  conditions:
    - 'React 19 的 use(Context) 与 use(Promise) 允许出现在条件判断（if）、循环以及早退 return 语句之后，但仍不得在事件处理函数、普通工具函数或类组件中调用'
    - '若需要按条件启用某段包含传统 Hook 的逻辑，可把条件移到 Hook 内部处理，或拆分为独立子组件并通过条件渲染挂载，而不是在条件语句内调用 Hook'
  approvalAndVerification: '任何使用 React 19 use(Promise) 的路径须通过组件与浏览器测试验证正常渲染、Suspense 降级与 Promise 拒绝时的 Error Boundary 恢复行为。'
relatedRules:
  - FE-REACT-001
  - FE-REACT-003
  - FE-REACT-007
  - FE-TS-001
keywords:
  zh:
    - Rules of Hooks
    - Hooks顶层调用
    - React 19 use API
    - 条件调用例外
    - 自定义Hook命名
    - Suspense边界
  en:
    - rules of hooks
    - top-level hooks
    - react 19 use api
    - conditional use exception
    - custom hooks
    - suspense boundary
---

## 正文规定

1. **传统 Hooks 必须仅在顶层无条件调用**：在 React 函数组件或自定义 Hook 中调用 `useState`、`useEffect`、`useMemo`、`useCallback`、`useRef`、`useContext` 及任意自定义 `use*` Hook 时，**必须保证它们位于函数顶层、在所有早退 `return` 之前**，严禁置于 `if` 条件分支、`for`/`while`/`.map()` 循环、`try/catch/finally` 代码块或嵌套回调中。
2. **仅从 React 函数调用 Hooks**：不得在普通 JavaScript 工具函数、类组件方法、事件处理回调或 `useMemo`/`useEffect` 回调体内调用 Hooks。
3. **准确区分 React 19 `use()` API 的条件调用例外**：
   - React 19 提供的 `use(Promise | Context)` 允许在 `if` 条件分支、早退 `return` 之后以及循环内部调用，可用于按需读取 `Context` 或解包来自服务端/缓存层的 `Promise`；注意用 `use()` 读取 Context 不支持 Server Components，服务端组件里不要照用这一路径；
   - `use()` **仍然必须**在 React 函数组件或自定义 Hook 内部调用，不得在事件处理器或普通模块函数中调用；
   - 不得以 `use()` 的条件调用特性为借口，把传统 Hook（例如 `useContext`、`useState` 或内部调用了传统 Hook 的自定义 Hook）放入条件或循环中；
   - 当 `use()` 读取 `Promise` 时，外层必须有 `<Suspense>` 承接挂起；Promise 可能拒绝时还必须有 Error Boundary 承接失败。不得在客户端渲染函数内每次无缓存地重新 `new Promise` / `fetch()` 后直接传给 `use()`。条件早退而未被 `use()` 消费的 Promise 若随后拒绝，同样须有人接：父级创建 Promise 时就要挂拒绝兜底（如缓存层统一处理），不能指望没执行的 `use()`（与 `FE-TS-001` 同口径）。
   - **禁止把 `use()` 包在 `try/catch/finally` 里**：挂起与拒绝靠外层边界处理，预期拒绝应在资源层先转换为可展示的业务结果。
4. **保持规范命名**：自定义 Hook 必须以 `use` 加大写字母命名（如 `useRuleFilter`）；内部不调用任何 Hook 或 `use()` 的纯工具函数不得以 `use` 开头命名。

## 原因与典型错误后果

React 依靠调用顺序关联各次渲染中的状态。若条件分支跳过或新增一次 `useState`，后续状态可能读错位置，也可能触发 Hook 数量不一致的运行时错误。首次访问正常不能证明切换条件后仍然安全。

React 19 允许在条件与循环中通过 `use()` 读取 Context 或 Promise，但不能把 `use()` 包在 `try/catch` 里。挂起与失败交给外层边界，也可先在资源层将预期拒绝转换为可展示的业务结果。

## 正例

```tsx
import { createContext, use, useState } from 'react';

interface DensityContextValue {
  readonly compact: boolean;
}

const DensityContext = createContext<DensityContextValue>({ compact: false });

interface RuleDetail {
  readonly id: string;
  readonly summary: string;
  readonly body: string;
}

interface RulePreviewCardProps {
  readonly enabled: boolean;
  readonly detailPromise: Promise<RuleDetail> | null;
}

export function RulePreviewCard({ enabled, detailPromise }: RulePreviewCardProps) {
  // 合法：所有传统 Hook 都在函数顶层、早退 return 之前无条件调用
  const [expanded, setExpanded] = useState(false);

  if (!enabled || detailPromise === null) {
    return null;
  }

  // 合法（React 19 官方例外）：use(Context) 与 use(Promise) 允许在早退条件之后调用
  // 前提：仍在 React 函数组件内部，且 detailPromise 由父级缓存/服务端传入并受 Suspense 保护；
  // enabled 为假时本组件不消费 detailPromise，其拒绝须由父级缓存层兜底
  const { compact } = use(DensityContext);
  const detail = use(detailPromise);

  return (
    <article data-compact={compact}>
      <p>{detail.summary}</p>
      <button type="button" aria-expanded={expanded} onClick={() => setExpanded((prev) => !prev)}>
        {expanded ? '收起' : '展开'}
      </button>
      {expanded && <p>{detail.body}</p>}
    </article>
  );
}
```

## 反例

```tsx
import { createContext, use, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext<'light' | 'dark'>('light');

interface BrokenPanelProps {
  readonly ruleId: string | null;
  readonly tags: readonly string[];
}

export function BrokenRulePanel({ ruleId, tags }: BrokenPanelProps) {
  if (!ruleId) {
    return <p>未选择规则</p>;
  }

  // 违规一：早退 return 之后调用传统 Hook，会在 ruleId 由空变为非空时破坏 Hook 链表顺序
  const [pinned, setPinned] = useState(false);

  // 违规二：误将传统 useContext 当作 React 19 use() 放入条件分支
  const theme = pinned ? useContext(ThemeContext) : 'light';

  // 违规三：在循环中调用传统 Hook，tags 长度变化将导致运行期崩溃
  for (const tag of tags) {
    useEffect(() => {
      console.info(tag);
    }, [tag]);
  }

  function handleInspect(): void {
    // 违规四：在事件处理函数中调用 React 19 use()，use() 同样只允许在组件或自定义 Hook 渲染期调用
    const currentTheme = use(ThemeContext);
    setPinned(currentTheme === 'dark');
  }

  return (
    <button type="button" data-theme={theme} onClick={handleInspect}>
      {ruleId}
    </button>
  );
}
```

## 例外与不适用条件

- **传统 Hooks 无例外**：`useState`、`useEffect`、`useMemo`、`useCallback`、`useRef`、`useContext` 及一切自定义 Hook 不接受任何“条件调用”或“循环调用”豁免；需要按条件启用时，可让顶层 Hook 在内部处理条件，或拆出独立子组件进行条件渲染。
- **React 19 `use()` 仅放宽条件与循环约束**：不放宽“必须在组件/自定义 Hook 内调用”的约束，也不适用于早于 React 19 的版本（React 18 及更早版本不存在 `use()` API）。
- **跨框架不适用**：Vue Composables、Svelte Runes 或 Angular Signals 拥有各自的上下文绑定规则，不得将本条机械套用到非 React 项目。

## 检查方式与覆盖边界

- **静态检查（`static`）**：本仓 `eslint.config.mjs` 已启用 `eslint-plugin-react-hooks` 7.1.1 的 `react-hooks/rules-of-hooks: 'error'`，并通过 `fixtures/lint/` 正反例 `.tsx` 夹具及 `examples/react-next/src/components/RuleChecklistClient.tsx` 生产路径内存探针验证。
- **真实浏览器样板与人工评审边界（`browser` / `manual`）**：`scripts/verify-examples.mjs` 在真实 Chromium 中验证 React 19 + Next.js 16 样板交互；静态规则依赖组件与 `use*` 命名约定，无法证明传入 `use(promise)` 的 Promise 是否在渲染期被重复创建或外包 `<Suspense>` 与 Error Boundary，这些边界仍须组件/浏览器测试与人工评审核验。
