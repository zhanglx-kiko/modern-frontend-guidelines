---
id: FE-REACT-003
titleZh: 仅在同步外部系统时使用 useEffect，不用它替代派生计算或事件响应
titleEn: Use useEffect only to synchronize with external systems, not for derived values or event responses
summaryEn: 'Use effects for external synchronization, derive values during render and submit writes from event handlers. Isolate detail state by record with key. Exhaustive dependencies and cleanup are mandatory under FE-REACT-007.'
level: 推荐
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
  - key: react-state-and-effects
    basis: 'React 19 官方指南明确指出 useEffect 用于连接并同步 React 之外的外部系统，纯数据派生应在渲染期直接计算，交互动作应放在事件处理器中。'
    boundary: '本条属于 React 架构与副作用治理建议，并非语言语法强制；复杂性能场景下可按需结合 useMemo、外部状态库或数据请求库降低手写 Effect 比例。'
verification:
  methods:
    - static
    - manual
  coverage: partial
  coverageSummary: 'react-hooks/no-deriving-state-in-effects 以 warn 提醒把 props/state 派生值经 Effect 同步进 state 的写法，覆盖 react-tsx 与夹具，warn 命中靠评审确认（改渲染期派生或 key 重置）；事件绕道状态等其余 Effect 滥用仍靠人工评审，依赖完整性由 FE-REACT-007 的 exhaustive-deps 切片覆盖。'
  checkers:
    - tool: eslint-plugin-react-hooks
      ruleKey: react-hooks/no-deriving-state-in-effects
      configRef: eslint.config.mjs
      optionsSummary: "'warn'（warn 不拦 CI，靠评审确认；覆盖 fixtures/lint/**/*.tsx 与 examples/react-next/src/**/*.tsx）"
      severity: warn
      requireTypeInfo: false
      targetScopes:
        - react-tsx
      targetPaths:
        - examples/react-next/src/components/RuleChecklistClient.tsx
  fixtures:
    - fixtures/lint/compliant/fe-react-003-no-deriving-state.tsx
    - fixtures/lint/violations/fe-react-003-no-deriving-state.tsx
  tests:
    - scripts/verify-fixtures.mjs
  manualReviewPoints:
    - '核对每个 useEffect 是否确实在同步外部系统；凡是在 Effect 内仅根据 props/state 调用 setState 生成派生值的代码，应改为渲染期直接计算或以 key 重置子树'
exceptions:
  allowed: true
  summary: '在已有成熟数据请求框架或明确需要与外部命令式库桥接时，可将 Effect 封装在专用自定义 Hook 或数据层；依赖与清理仍须遵守 FE-REACT-007。'
  conditions:
    - '需要按浏览器渲染后的真实几何尺寸（getBoundingClientRect）同步测布局、避免闪烁时，可使用 useLayoutEffect 替代 useEffect（依赖与清理见 FE-REACT-007）'
    - '使用 React 19 use() + Suspense 或框架数据层管理异步加载时，无需手写数据拉取型 useEffect，应优先采用框架推荐机制'
  approvalAndVerification: '封装外部库或复杂同步的自定义 Hook 须在评审中说明为何必须用 Effect 同步外部系统，而非渲染期派生或事件处理。'
relatedRules:
  - FE-CMP-005
  - FE-CMP-001
  - FE-ASYNC-001
  - FE-PERF-003
  - FE-REACT-001
  - FE-SSR-001
  - FE-REACT-007
keywords:
  zh:
    - useEffect边界
    - 外部系统同步
    - 避免多余Effect
    - 派生状态
    - 事件处理
  en:
    - useEffect
    - external system sync
    - derived state
    - event handler
    - you might not need an effect
---

## 正文规定

本条为【推荐】级：Effect 动机限定（只同步外部系统）按场景取舍但须能说明理由。清理函数与依赖数组完整性是强制级，见 `FE-REACT-007`，不在本条取舍范围内。

1. **严格限定 `useEffect` 的使用动机**：仅当组件需要与 React 之外的**外部系统**保持同步时（例如浏览器全局事件、定时器、WebSocket、`IntersectionObserver`、第三方非 React DOM 组件、基于当前展示参数的网络订阅或拉取），才应编写 `useEffect`。
2. **禁止用 `useEffect` 替代纯派生计算或事件响应**：
   - 可由现有 `props` 与 `state` 直接推导的值，应在渲染期间直接计算（开销显著时使用 `useMemo`），不得额外维护一份冗余 `state` 再用 `useEffect` 同步写入；
   - 由用户点击、提交等显式交互引发的动作应写在对应事件处理函数中，不得通过“事件里改一个状态 -> `useEffect` 里监听它去发请求”绕远路；
   - 切换目标实体需要重置子表单状态时，优先通过变更子组件 `key` 重置实例，而非在 `useEffect` 中批量手动重置字段。

## 原因与典型错误后果

评审时先问触发原因。直接打开详情链接、点击搜索结果或使用浏览器后退，都需要同步当前记录。只有用户确认保存时才需要提交修改。用“进入已编辑状态”触发提交，恢复本地草稿也可能意外发出写请求。

- **事件被状态绕远路**：用“改状态 -> Effect 监听 -> 发请求”替代事件处理，恢复草稿、切换主题等非提交动作也可能意外触发写请求；
- **冗余状态与双重渲染闪烁**：在 `useEffect` 中把 `props` 同步到 `state`，会导致组件先用旧状态提交一次屏幕绘制，再紧接着触发第二次重渲染，造成肉眼可见的闪屏并放大级联重渲染链；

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

## 反例

```tsx
import { useEffect, useState } from 'react';

export function BadEffectPanel({
  items,
  filterKeyword,
  onSave
}: {
  items: readonly string[];
  filterKeyword: string;
  onSave: () => void;
}) {
  const [visibleItems, setVisibleItems] = useState<readonly string[]>([]);
  const [saveRequested, setSaveRequested] = useState(false);

  // 违规一：用 useEffect 同步纯派生状态，造成多余渲染与首帧空白闪烁
  useEffect(() => {
    setVisibleItems(items.filter((item) => item.includes(filterKeyword)));
  }, [items, filterKeyword]);

  // 违规二：用户动作绕道状态再由 Effect 执行，恢复草稿等非提交路径也可能误触发保存
  useEffect(() => {
    if (saveRequested) onSave();
  }, [saveRequested, onSave]);

  return (
    <div>
      <p>{visibleItems.length}</p>
      <button type="button" onClick={() => setSaveRequested(true)}>
        保存
      </button>
    </div>
  );
}
```

## 例外与不适用条件

- **布局同步场景**：当需要在浏览器绘制前同步读取 DOM 布局尺寸以避免视觉跳动（如测量 Tooltip 定位）时，可使用 `useLayoutEffect`（依赖与清理见 `FE-REACT-007`），并注意 SSR 环境不执行 `useLayoutEffect`、服务端渲染时 React 会给出警告，且水合首帧布局可能跳动，须给服务端首帧一个可接受的占位。
- **成熟请求库替代**：业务项目若采用 TanStack Query、SWR 或元框架服务端数据加载，应优先使用框架层缓存与取消机制，无需重复手写网络请求型 `useEffect`。
- **推荐级别说明**：本条定级为“推荐”，允许在遗留代码重构过渡期分步移除冗余 Effect；但依赖完整与对称清理是强制级（`FE-REACT-007`），不得以本条等级为由省略。

## 检查方式与覆盖边界

- **对照测试**。直接打开 B，再从 A 切到 B 并让 A 晚到。两条路径在 B 成功前都只显示加载态，B 失败后用键盘重试，检查按钮焦点及错误消失。恢复草稿、切换主题、前进后退时统计保存请求，应为零。另在窄屏对照 SSR 与水合首帧，测量值只在挂载后出现。以上是本段正例的复核步骤，样板测试仅覆盖样板自身。
- **静态检查切片（`static`，`partial`，`warn`）**：`react-hooks/no-deriving-state-in-effects` 以 `warn` 提醒把 props/state 派生值经 Effect 同步进 state，正反例夹具在 `fixtures/lint/`，命中靠评审确认改渲染期派生或 key 重置；“事件绕道状态”等其余冗余 Effect 仍靠人工评审，依赖完整性由 `FE-REACT-007` 的 `exhaustive-deps` 切片覆盖。
