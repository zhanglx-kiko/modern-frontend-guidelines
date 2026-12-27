---
id: FE-REACT-007
titleZh: useEffect 必须声明完整依赖并返回对称清理函数
titleEn: Declare exhaustive useEffect dependencies and return symmetric cleanup
summaryEn: 'Declare all reactive dependencies an effect reads and clean up listeners, timers, subscriptions and pending requests symmetrically, so stale closures and leaks cannot survive unmount or parameter changes.'
level: 强制
chapter: '07'
domain: REACT
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - browser
    - universal
  phases:
    - authoring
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
    - 订阅浏览器 DOM 事件、定时器、WebSocket 与第三方非 React 组件实例
    - 根据 Props/State 变化同步拉取外部数据并在卸载或切换时清理
sources:
  - key: react-use-effect-event
    basis: 'React 19.2+ 官方参考：useEffectEvent 把非响应式逻辑抽为 Effect Event，读取最新 props/state 而不进依赖数组，只能在 Effect（或其他 Effect Event）内调用，身份不稳定，eslint-plugin-react-hooks 强制此限制。'
    boundary: '不得用它逃避本应声明的依赖；19.2 以下版本没有这个 API，仍逐项列依赖。'
  - key: react-eslint-hooks-rules
    basis: '官方 eslint-plugin-react-hooks 的 react-hooks/exhaustive-deps 规则可静态核查 Effect 依赖数组是否遗漏闭包读取的响应式值。'
    boundary: 'exhaustive-deps 只能检查依赖是否齐全，无法判断清理函数是否真正取消了外部订阅或阻止了过期响应写回。'
  - key: lx-engineering-policy
    basis: '凌霄版将“依赖数组完整诚实 + 对称清理”定为强制级：缺失即陈旧闭包或泄漏，不是风格取舍；Effect 动机限定（只同步外部系统）为推荐级，见 FE-REACT-003。'
    boundary: '本仓 exhaustive-deps 以 error 运行拦 CI，与本条【强制】等级对齐；它仍只能查依赖齐全与否，清理对称性靠评审与测试。'
verification:
  methods:
    - static
    - browser
    - manual
  coverage: partial
  coverageSummary: '根仓 eslint.config.mjs 已启用 eslint-plugin-react-hooks 7.1.1 的 react-hooks/exhaustive-deps（error，拦 CI，与本条【强制】等级对齐），并绑定正反例夹具与 examples/react-next/ 生产路径内存探针；异步清理的乱序保护仍须结合浏览器验证与人工评审核验。'
  checkers:
    - tool: eslint-plugin-react-hooks
      ruleKey: react-hooks/exhaustive-deps
      configRef: eslint.config.mjs
      optionsSummary: "'error'（拦 CI，与本条【强制】等级对齐，覆盖 fixtures/lint/**/*.tsx 与 examples/react-next/src/**/*.tsx）"
      severity: error
      requireTypeInfo: false
      targetScopes:
        - react-tsx
      targetPaths:
        - examples/react-next/src/components/RuleChecklistClient.tsx
  fixtures:
    - fixtures/lint/compliant/fe-react-007-exhaustive-deps.tsx
    - fixtures/lint/violations/fe-react-007-missing-dep.tsx
  tests:
    - scripts/verify-fixtures.mjs
    - scripts/verify-examples.mjs
  manualReviewPoints:
    - '核对依赖数组是否完整包含 Effect 体内读取的所有响应式值（抽为 useEffectEvent 的非响应式逻辑除外，且 Effect Event 本身不得列入依赖），严禁使用 eslint-disable 注释跳过 react-hooks/exhaustive-deps'
    - '核对监听、定时器、第三方实例与异步请求类 Effect 是否均返回对称清理函数（含 AbortController 或局部 ignore 过期保护标志）'
    - '核对在 React StrictMode 下挂载 -> 清理 -> 重挂载循环中，不会出现重复监听器、泄露定时器或过期响应覆盖新状态'
exceptions:
  allowed: true
  summary: '在已有成熟数据请求框架或明确需要与外部命令式库桥接时，可将 Effect 封装在专用自定义 Hook 或数据层，但仍须遵守完整依赖与对称清理原则。'
  conditions:
    - '需要按浏览器渲染后的真实几何尺寸（getBoundingClientRect）同步测布局、避免闪烁时，可使用 useLayoutEffect 替代 useEffect，并同样提供清理函数与完整依赖'
    - '与外部命令式库或成熟数据层桥接的 Effect 可封装进专用自定义 Hook，组件只消费 Hook 的返回值；封装不豁免完整依赖与对称清理，Hook 内部照样受本条约束'
  approvalAndVerification: '封装外部库或复杂同步的自定义 Hook 须在 StrictMode 下通过单元或浏览器测试验证卸载与参数快速切换时的清理完整性。'
relatedRules:
  - FE-REACT-003
  - FE-ASYNC-001
  - FE-PERF-003
  - FE-REACT-001
  - FE-REACT-002
  - FE-SSR-008
keywords:
  zh:
    - useEffect依赖
    - 依赖数组完整
    - 清理函数
    - exhaustive-deps
    - 过期请求防护
    - useEffectEvent
    - 少写依赖
    - 漏写依赖
    - 缺少依赖
    - 依赖不全
    - 卸载后还在监听
  en:
    - useEffect dependencies
    - exhaustive deps
    - effect cleanup
    - abort controller
    - stale closure
    - useEffectEvent
---

## 正文规定

本条为【强制】级：清理函数与依赖数组完整性缺失即泄漏/陈旧闭包，不是取舍项。Effect 该不该写（动机限定）见推荐级 `FE-REACT-003`；决定写了，就必须满足本条。

1. **声明完整、诚实的依赖数组**：Effect 体内读取的所有响应式值（`props`、`state` 以及组件体内派生的变量和函数）都**必须**如实列入依赖数组。禁止通过 `eslint-disable` 屏蔽 `react-hooks/exhaustive-deps` 来“让它只在挂载时运行一次”；若依赖触发了预期外的重跑，应通过函数式更新 `setState((prev) => ...)`、将常量或纯函数移出组件、在 Effect 内部声明局部函数等方式重构代码。只读最新值、不应触发重订阅的非响应式逻辑，React 19.2+ 应抽为 `useEffectEvent`（Effect Event）：它在 Effect 触发时读取最新 `props`/`state`，本身不具响应式、**不得列入依赖数组**，也只能从 Effect 内部调用，不得在渲染期或事件处理器里调用、不得传给其他组件或 Hook；低于 19.2 的版本没有这个 API，仍按全列依赖处理。接入时确认 `eslint-plugin-react-hooks` 版本能识别 Effect Event 不进依赖，避免 lint 反过来要求补上。
2. **始终返回对称清理函数**：凡是注册监听器、定时器、观察者、第三方实例或发起异步请求的 `useEffect`，都必须返回清理函数（`return () => { ... }`）撤销注册或通过 `AbortController` 或等价的过期保护（如局部 `cancelled` 标志）阻断过期响应写回——两者满足其一即可，请求类优先 `AbortController`，不可取消的任务用代次/标志兜底（协同遵守 `FE-ASYNC-001` 与 `FE-PERF-003`）。

## 原因与典型错误后果

- **隐藏依赖导致闭包陈旧（Stale Closure）**：为了“避免重跑”而刻意删减依赖并压制 lint 告警，会让回调长期持有过期的 `props`/`state` 快照，在用户切换筛选条件或账号后提交错误数据；
- **缺少清理引发泄漏与竞态**：忘记移除 `window` 监听器、关闭 `setInterval` 或中止旧请求，在路由切换与参数快速变更后会引发内存持续增长，甚至出现旧接口晚到覆盖当前详情页的严重竞态缺陷。

## 正例

```tsx
import { useEffect, useState } from 'react';

type Result = { status: 'loading' } | { status: 'ready'; title: string } | { status: 'error' };

function Detail({ ruleId }: { ruleId: string }) {
  const [result, setResult] = useState<Result>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  // 同步外部网络资源，完整声明目标 ruleId 和重试次数 attempt，
  // 同时结合 AbortController 与局部 cancelled 标志对称清理
  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;
    const timer = setTimeout(() => controller.abort(), 8_000);

    async function loadDetail(): Promise<void> {
      try {
        const response = await fetch(`/api/rules/${encodeURIComponent(ruleId)}`, {
          signal: controller.signal
        });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const payload: unknown = await response.json();
        if (cancelled) return;
        setResult({ status: 'ready', title: String(payload) });
      } finally {
        clearTimeout(timer);
      }
    }

    loadDetail().catch(() => {
      if (!cancelled) setResult({ status: 'error' });
    });

    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller.abort();
    };
  }, [ruleId, attempt]);

  return (
    <p role="status">
      {result.status === 'loading' && '正在加载详情'}
      {result.status === 'ready' && result.title}
      {result.status === 'error' && '详情加载失败'}
      <button type="button" onClick={() => setAttempt((n) => n + 1)}>
        重新加载
      </button>
    </p>
  );
}
```

非响应式逻辑抽为 Effect Event 的写法（React 19.2+；`createConnection` / `showToast` 为节选的外部系统与提示函数）：`theme` 只在连接成功时读最新值，不进依赖，切换主题不会重连；`roomId` 是响应式依赖，变化时清理并重连。

```tsx
// createConnection / showToast 是外部依赖示意，节选自真实工程时替换为实际实现
import { useEffect, useEffectEvent } from 'react';

function ChatRoom({ roomId, theme }: { roomId: string; theme: string }) {
  const onConnected = useEffectEvent(() => {
    showToast(`已连接 ${roomId}`, theme);
  });

  useEffect(() => {
    const connection = createConnection(roomId);
    connection.on('connected', () => onConnected());
    connection.connect();
    return () => connection.disconnect();
  }, [roomId]); // onConnected 不列入依赖：Effect Event 非响应式，列入反而是错的

  return <p>{roomId}</p>;
}
```

## 反例

```tsx
import { useEffect, useState } from 'react';

export function BadEffectPanel({ ruleId }: { ruleId: string }) {
  const [detail, setDetail] = useState<string | null>(null);

  // 违规：遗漏 ruleId 依赖、未提供清理函数、未防过期响应覆盖
  useEffect(() => {
    fetch(`/api/rules/${ruleId}`)
      .then((res) => res.json())
      .then((data) => setDetail(String(data)));

    const timer = window.setInterval(() => {
      console.info('heartbeat', ruleId);
    }, 5000);
    // 违规：未返回 clearInterval(timer)，卸载后定时器永久泄漏
    void timer;
  }, []);

  return <p>{detail}</p>;
}
```

## 例外与不适用条件

- **布局同步场景**：当需要在浏览器绘制前同步读取 DOM 布局尺寸以避免视觉跳动（如测量 Tooltip 定位）时，可使用 `useLayoutEffect`，但仍须遵守完整依赖与清理要求，并注意 SSR 环境不执行 `useLayoutEffect`、服务端渲染时 React 会给出警告，且水合首帧布局可能跳动，须给服务端首帧一个可接受的占位（水合确定性见 `FE-SSR-008`）。
- **专用自定义 Hook 封装**：跟外部命令式库或数据层打交道的 Effect，可以收进一个专用自定义 Hook，组件只拿返回值。封装只是把代码挪个地方，完整依赖和对称清理在 Hook 里面照样要做到，不能借封装把义务藏起来。
- **成熟请求库替代**：业务项目若采用 TanStack Query、SWR 或元框架服务端数据加载，应优先使用框架层缓存与取消机制，无需重复手写网络请求型 `useEffect`；手写的 Effect 仍受本条约束。

## 检查方式与覆盖边界

- **静态检查（`static`）**：本仓 `eslint.config.mjs` 已启用 `eslint-plugin-react-hooks` 7.1.1 的 `react-hooks/exhaustive-deps: 'error'`，并通过 `fixtures/lint/` 正反例 `.tsx` 夹具及 `examples/react-next/src/components/RuleChecklistClient.tsx` 生产路径探针验证。`error` 意味着缺依赖直接拦 CI，与本条【强制】等级对齐；确属误报时改写法重构，不要用 `eslint-disable` 屏蔽。
- **真实浏览器样板与人工评审边界（`browser` / `manual`）**：`scripts/verify-examples.mjs` 在真实 Chromium 中运行 React 19 样板；静态规则不能验证异步清理后是否正确防御了乱序写回，仍须通过单元/浏览器时序测试与人工评审核查（StrictMode 挂载-清理-重挂载无重复监听、参数快速切换无过期覆盖）。
