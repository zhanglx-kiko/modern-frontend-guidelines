---
id: FE-REACT-003
titleZh: 仅在同步外部系统时使用 useEffect 并声明完整依赖与清理函数
titleEn: Use useEffect only to synchronize with external systems with exhaustive dependencies and cleanup
summaryEn: 'Use effects for external synchronization, derive values during render and submit writes from event handlers. Isolate detail state by record, declare all reactive dependencies and clean up pending work.'
level: 推荐
chapter: '07'
domain: REACT
status: active
introducedIn: '0.1.0'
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
  - key: react-state-and-effects
    basis: 'React 19 官方指南明确指出 useEffect 用于连接并同步 React 之外的外部系统，纯数据派生应在渲染期直接计算，交互动作应放在事件处理器中，且外部同步应成对提供清理逻辑。'
    boundary: '本条属于 React 架构与副作用治理建议，并非语言语法强制；复杂性能场景下可按需结合 useMemo、外部状态库或数据请求库降低手写 Effect 比例。'
  - key: react-use-effect-event
    basis: 'React 19.2+ 官方参考：useEffectEvent 把非响应式逻辑抽为 Effect Event，读取最新 props/state 而不进依赖数组，只能在 Effect（或其他 Effect Event）内调用，身份不稳定，eslint-plugin-react-hooks 强制此限制。'
    boundary: '不得用它逃避本应声明的依赖；19.2 以下版本没有这个 API，仍逐项列依赖。'
  - key: react-eslint-hooks-rules
    basis: '官方 eslint-plugin-react-hooks 的 react-hooks/exhaustive-deps 规则可静态核查 Effect 依赖数组是否遗漏闭包读取的响应式值。'
    boundary: 'exhaustive-deps 只能检查依赖是否齐全，无法判断某段逻辑是否本就不该写入 useEffect，也无法判断清理函数是否真正取消了外部订阅或阻止了过期响应写回。'
verification:
  methods:
    - static
    - browser
    - manual
  coverage: partial
  coverageSummary: '根仓 eslint.config.mjs 已启用 eslint-plugin-react-hooks 7.1.1 的 react-hooks/exhaustive-deps（warn，与推荐级一致、CI 不拦，硬性子项靠评审清零告警），并绑定正反例夹具与 examples/react-next/ 生产路径内存探针；是否滥用 Effect 同步派生值及异步清理的乱序保护仍须结合浏览器验证与人工评审核验。'
  checkers:
    - tool: eslint-plugin-react-hooks
      ruleKey: react-hooks/exhaustive-deps
      configRef: eslint.config.mjs
      optionsSummary: "'warn'（推荐级规则，覆盖 fixtures/lint/**/*.tsx 与 examples/react-next/src/**/*.tsx）"
      severity: warn
      requireTypeInfo: false
      targetScopes:
        - react-tsx
      targetPaths:
        - examples/react-next/src/components/RuleChecklistClient.tsx
  fixtures:
    - fixtures/lint/compliant/fe-react-003-exhaustive-deps.tsx
    - fixtures/lint/violations/fe-react-003-missing-dep.tsx
  tests:
    - scripts/verify-fixtures.mjs
    - scripts/verify-examples.mjs
  manualReviewPoints:
    - '核对每个 useEffect 是否确实在同步外部系统；凡是在 Effect 内仅根据 props/state 调用 setState 生成派生值的代码，应改为渲染期直接计算或以 key 重置子树'
    - '核对依赖数组是否完整包含 Effect 体内读取的所有响应式值（抽为 useEffectEvent 的非响应式逻辑除外，且 Effect Event 本身不得列入依赖），严禁使用 eslint-disable 注释跳过 react-hooks/exhaustive-deps'
    - '核对监听、定时器、第三方实例与异步请求类 Effect 是否均返回对称清理函数（含 AbortController 或局部 ignore 过期保护标志）'
    - '核对在 React StrictMode 下挂载 -> 清理 -> 重挂载循环中，不会出现重复监听器、泄露定时器或过期响应覆盖新状态'
exceptions:
  allowed: true
  summary: '在已有成熟数据请求框架或明确需要与外部命令式库桥接时，可将 Effect 封装在专用自定义 Hook 或数据层，但仍须遵守完整依赖与对称清理原则。'
  conditions:
    - '需要基于浏览器渲染后真实几何尺寸（getBoundingClientRect）同步布局测量避免闪烁时，可使用 useLayoutEffect 替代 useEffect，并同样提供清理函数与完整依赖'
    - '使用 React 19 use() + Suspense 或框架数据层管理异步加载时，无需手写数据拉取型 useEffect，应优先采用框架推荐机制'
  approvalAndVerification: '封装外部库或复杂同步的自定义 Hook 须在 StrictMode 下通过单元或浏览器测试验证卸载与参数快速切换时的清理完整性。'
relatedRules:
  - FE-CMP-005
  - FE-CMP-001
  - FE-ASYNC-001
  - FE-PERF-003
  - FE-REACT-001
  - FE-SSR-001
keywords:
  zh:
    - useEffect边界
    - 外部系统同步
    - 依赖数组完整
    - 清理函数
    - 避免多余Effect
    - 过期请求防护
  en:
    - useEffect
    - external system sync
    - exhaustive deps
    - effect cleanup
    - derived state
    - abort controller
---

## 正文规定

本条为【推荐】级：其中清理函数与依赖数组完整性是硬性子项（缺失即泄漏/陈旧闭包），Effect 动机限定（只同步外部系统）为建议子项，按场景取舍但须能说明理由。

1. **严格限定 `useEffect` 的使用动机**：仅当组件需要与 React 之外的**外部系统**保持同步时（例如浏览器全局事件、定时器、WebSocket、`IntersectionObserver`、第三方非 React DOM 组件、基于当前展示参数的网络订阅或拉取），才应编写 `useEffect`。
2. **禁止用 `useEffect` 替代纯派生计算或事件响应**：
   - 可由现有 `props` 与 `state` 直接推导的值，应在渲染期间直接计算（开销显著时使用 `useMemo`），不得额外维护一份冗余 `state` 再用 `useEffect` 同步写入；
   - 由用户点击、提交等显式交互引发的动作应写在对应事件处理函数中，不得通过“事件里改一个状态 -> `useEffect` 里监听它去发请求”绕远路；
   - 切换目标实体需要重置子表单状态时，优先通过变更子组件 `key` 重置实例，而非在 `useEffect` 中批量手动重置字段。
3. **声明完整、诚实的依赖数组**：Effect 体内读取的所有响应式值（`props`、`state` 以及组件体内派生的变量和函数）都**必须**如实列入依赖数组。禁止通过 `eslint-disable` 屏蔽 `react-hooks/exhaustive-deps` 来“让它只在挂载时运行一次”；若依赖触发了预期外的重跑，应通过函数式更新 `setState((prev) => ...)`、将常量或纯函数移出组件、在 Effect 内部声明局部函数等方式重构代码。只读最新值、不应触发重订阅的非响应式逻辑，React 19.2+ 应抽为 `useEffectEvent`（Effect Event）：它在 Effect 触发时读取最新 `props`/`state`，本身不具响应式、**不得列入依赖数组**，也只能从 Effect 内部调用，不得在渲染期或事件处理器里调用、不得传给其他组件或 Hook；低于 19.2 的版本没有这个 API，仍按全列依赖处理。接入时确认 `eslint-plugin-react-hooks` 版本能识别 Effect Event 不进依赖，避免 lint 反过来要求补上。
4. **始终返回对称清理函数**：凡是注册监听器、定时器、观察者、第三方实例或发起异步请求的 `useEffect`，都必须返回清理函数（`return () => { ... }`）撤销注册或通过 `AbortController` 或等价的过期保护（如局部 `cancelled` 标志）阻断过期响应写回——两者满足其一即可，请求类优先 `AbortController`，不可取消的任务用代次/标志兜底（协同遵守 `FE-ASYNC-001` 与 `FE-PERF-003`）。

## 原因与典型错误后果

评审时先问触发原因。直接打开详情链接、点击搜索结果或使用浏览器后退，都需要同步当前记录。只有用户确认保存时才需要提交修改。用“进入已编辑状态”触发提交，恢复本地草稿也可能意外发出写请求。

- **冗余状态与双重渲染闪烁**：在 `useEffect` 中把 `props` 同步到 `state`，会导致组件先用旧状态提交一次屏幕绘制，再紧接着触发第二次重渲染，造成肉眼可见的闪屏并放大级联重渲染链；
- **隐藏依赖导致闭包陈旧（Stale Closure）**：为了“避免重跑”而刻意删减依赖并压制 lint 告警，会让回调长期持有过期的 `props`/`state` 快照，在用户切换筛选条件或账号后提交错误数据；
- **缺少清理引发泄漏与竞态**：忘记移除 `window` 监听器、关闭 `setInterval` 或中止旧请求，在路由切换与参数快速变更后会引发内存持续增长，甚至出现旧接口晚到覆盖当前详情页的严重竞态缺陷。

## 正例

列表和视口监听保留在外层（视口宽度这类外部可变值，官方更推荐 `useSyncExternalStore` 订阅，下例用 Effect 同步是可接受的简化写法；手写 fetch 无缓存去重，共享服务器数据应走查询缓存层，见 `FE-CMP-005`）。把 `key` 放在随记录切换而重置的详情子树上，避免先画出旧记录再等 Effect 清空它。若子树还包含未提交的草稿，应先按业务约定保留或确认舍弃，不能靠换键静默丢弃。

```tsx
import { useEffect, useState } from 'react';

interface RuleDetail {
  readonly id: string;
  readonly title: string;
}

function isRuleDetail(value: unknown, expectedId: string): value is RuleDetail {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    'id' in value &&
    'title' in value &&
    typeof value.id === 'string' &&
    value.id === expectedId &&
    typeof value.title === 'string' &&
    value.title.trim().length > 0
  );
}

interface RuleDetailPanelProps {
  readonly ruleId: string;
  readonly filterKeyword: string;
  readonly items: readonly RuleDetail[];
}

export function RuleDetailPanel({ ruleId, filterKeyword, items }: RuleDetailPanelProps) {
  // SSR 与水合首帧都不输出猜测的宽度，挂载后才测量。
  const [viewportWidth, setViewportWidth] = useState<number>();

  // 合规一：派生列表直接在渲染期计算，不使用多余 useEffect + setState
  const visibleItems = items.filter((item) =>
    item.title.toLowerCase().includes(filterKeyword.trim().toLowerCase())
  );

  // 合规二：同步外部浏览器 resize 事件，依赖诚实且返回对称清理函数
  useEffect(() => {
    function handleResize(): void {
      setViewportWidth(window.innerWidth);
    }
    window.addEventListener('resize', handleResize);
    handleResize();
    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return (
    <section data-viewport={viewportWidth}>
      <p>匹配条目：{visibleItems.length}</p>
      <Detail key={ruleId} ruleId={ruleId} />
    </section>
  );
}

type Result = { status: 'loading' } | { status: 'ready'; detail: RuleDetail } | { status: 'error' };

function Detail({ ruleId }: { ruleId: string }) {
  const [result, setResult] = useState<Result>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  // 合规三：同步外部网络资源，完整声明目标 ruleId 和重试次数 attempt，同时结合 AbortController 与局部 cancelled 标志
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
        if (!isRuleDetail(payload, ruleId)) {
          throw new Error('规则详情返回结构无效或与目标编号不匹配');
        }
        setResult({ status: 'ready', detail: payload });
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

  function reload(): void {
    if (result.status === 'loading') return;
    setResult({ status: 'loading' });
    setAttempt((n) => n + 1);
  }

  return (
    <>
      <p role="status">
        {result.status === 'loading' && '正在加载详情'}
        {result.status === 'ready' && result.detail.title}
        {result.status === 'error' && '详情加载失败，请重新加载'}
      </p>
      {/* aria-disabled 而非 disabled：加载中仍可聚焦、焦点不丢，点击由 reload 内守卫挡住；
          需要真禁用（不可聚焦）的场景不要照抄这个选择 */}
      <button type="button" aria-disabled={result.status === 'loading'} onClick={reload}>
        重新加载
      </button>
    </>
  );
}
```

非响应式逻辑抽为 Effect Event 的写法（React 19.2+；`createConnection` / `showToast` 为节选的外部系统与提示函数）：`theme` 只在连接成功时读最新值，不进依赖，切换主题不会重连；`roomId` 是响应式依赖，变化时清理并重连。

```tsx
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

interface RuleDetail {
  readonly id: string;
  readonly title: string;
}

export function BadEffectPanel({
  ruleId,
  filterKeyword,
  items
}: {
  ruleId: string;
  filterKeyword: string;
  items: readonly RuleDetail[];
}) {
  const [visibleItems, setVisibleItems] = useState<readonly RuleDetail[]>([]);
  const [detail, setDetail] = useState<RuleDetail | null>(null);

  // 违规一：用 useEffect 同步纯派生状态，造成多余渲染与首帧空白闪烁
  useEffect(() => {
    setVisibleItems(items.filter((item) => item.title.includes(filterKeyword)));
  }, [items, filterKeyword]);

  // 违规二：遗漏 ruleId 依赖、未提供清理函数、未防过期响应覆盖
  useEffect(() => {
    fetch(`/api/rules/${ruleId}`)
      .then((res) => res.json())
      .then((data: RuleDetail) => setDetail(data));

    const timer = window.setInterval(() => {
      console.info('heartbeat', ruleId);
    }, 5000);
    // 违规三：未返回 clearInterval(timer)，卸载后定时器永久泄漏
    void timer;
  }, []);

  return (
    <div>
      <p>{visibleItems.length}</p>
      <p>{detail?.title}</p>
    </div>
  );
}
```

## 例外与不适用条件

- **布局同步场景**：当需要在浏览器绘制前同步读取 DOM 布局尺寸以避免视觉跳动（如测量 Tooltip 定位）时，可使用 `useLayoutEffect`，但仍须遵守完整依赖与清理要求，并注意 SSR 环境不执行 `useLayoutEffect`、服务端渲染时 React 会给出警告，且水合首帧布局可能跳动，须给服务端首帧一个可接受的占位。
- **成熟请求库替代**：业务项目若采用 TanStack Query、SWR 或元框架服务端数据加载，应优先使用框架层缓存与取消机制，无需重复手写网络请求型 `useEffect`。
- **推荐级别说明**：本条定级为“推荐”，允许在遗留代码重构过渡期分步移除冗余 Effect，但新增代码中涉及外部订阅、定时器或异步竞态的清理不得省略。

## 检查方式与覆盖边界

- **对照测试**。直接打开 B，再从 A 切到 B 并让 A 晚到。两条路径在 B 成功前都只显示加载态，B 失败后用键盘重试，检查按钮焦点及错误消失。恢复草稿、切换主题、前进后退时统计保存请求，应为零。另在窄屏对照 SSR 与水合首帧，测量值只在挂载后出现。以上是本段正例的复核步骤，样板测试仅覆盖样板自身。
- **静态检查（`static`）**：本仓 `eslint.config.mjs` 已启用 `eslint-plugin-react-hooks` 7.1.1 的 `react-hooks/exhaustive-deps: 'warn'`（与本条【推荐】等级一致），并通过 `fixtures/lint/` 正反例 `.tsx` 夹具及 `examples/react-next/src/components/RuleChecklistClient.tsx` 生产路径探针验证。warn 意味着 CI 不拦、硬性子项没有门禁强度：本仓靠评审清零告警，下游若要把依赖完整性当硬门禁，应升为 `error` 并把推荐级定位讲清，不要以为 warn 等于可忽略。
- **真实浏览器样板与人工评审边界（`browser` / `manual`）**：`scripts/verify-examples.mjs` 在真实 Chromium 中运行 React 19 样板；静态规则无法识别“本可用渲染期派生替代的冗余 Effect”，也不能验证异步清理后是否正确防御了乱序写回，仍须通过单元/浏览器时序测试与人工评审核查。
