---
id: FE-SVELTE-002
titleZh: 仅在同步外部副作用时使用 $effect 并返回清理函数
titleEn: Use Svelte 5 $effect only for external side effects with teardown cleanup, never for derivable state
summaryEn: 'Use Svelte 5 $effect for external systems. Track dependencies synchronously and return teardown for resources and pending work. Derive values with $derived and distinguish pending data from an empty result.'
level: 强制
chapter: '10'
domain: SVELTE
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
    - name: Svelte
      version: '5.x'
  metaFrameworks: []
  scenarios:
    - Svelte 5 组件同步原生 DOM、Canvas、观察者、定时器或第三方外部库实例
    - 根据 Rune 状态变化触发可取消的客户端外部请求并释放资源
sources:
  - key: svelte-runes-effect
    basis: 'Svelte 5 的 $effect 在浏览器中执行，追踪同步读取的响应式依赖，并在重跑前及销毁时调用返回的清理函数。官方建议避免在 Effect 中同步派生状态。'
    boundary: '本条适用于 Svelte 5 Runes 模式的 $effect / $effect.pre；$effect 在 SSR 阶段不执行，不可承担首屏服务端渲染所需数据准备。'
  - key: lx-engineering-policy
    basis: '凌霄版禁止用 $effect 镜像可直接派生的状态，要求带异步或外部句柄的 $effect 同步读取依赖、返回清理函数并守卫过期结果。'
    boundary: '属于 Svelte 5 副作用治理强制规范；纯计算状态与用户点击交互动作应分别归入 $derived 与事件处理器。'
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: '当前手册基线将本条登记为人工代码评审与行为验收；静态规则难以判断某段 $effect 逻辑是否本可由 $derived 替代，也难以自动验证 await 之后的依赖追踪盲区与过期竞态保护，须通过单测与评审兜底。'
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - '核对所有 $effect 是否确实在同步外部系统，不存在“在 $effect 中读取状态 A 再写入可由 $derived 直接计算的状态 B”的反模式'
    - '核对每个创建监听器、定时器、Observer、第三方实例或发起请求的 $effect 是否均返回对称清理函数（teardown）'
    - '核对异步请求型 $effect 是否在同步主体顶部读取了所有依赖 Rune（未把首次读取藏在 await 或 setTimeout 之后导致依赖丢失）'
    - '核对异步 $effect 的清理函数是否同时执行 controller.abort() 与局部失效标记置位，保护数据与加载态不被过期响应覆盖'
exceptions:
  allowed: true
  summary: '需要在 DOM 更新前读取布局信息时可使用 $effect.pre，仅做一次性无句柄外部同步时可不返回清理函数，但禁止借此把派生计算塞入 $effect。'
  conditions:
    - '需要在 Svelte 提交 DOM 变更之前测量滚动位置或几何尺寸以保持视觉连续（如聊天列表自动滚底）时，可使用 $effect.pre，但同样须遵守依赖同步读取与清理原则'
    - '不持有任何外部句柄、监听器、定时器或异步在途任务的极简同步外部调用（如单向同步 document.title）无需返回空清理函数'
  approvalAndVerification: '涉及 $effect.pre 或异步外部桥接的组件须通过组件/浏览器测试验证依赖切换、快速连续触发与卸载销毁时的行为正确性。'
relatedRules:
  - FE-SVELTE-001
  - FE-PERF-003
  - FE-ASYNC-001
keywords:
  zh:
    - Svelte $effect
    - 清理函数teardown
    - 禁止同步派生状态
    - 同步依赖追踪
    - 外部副作用
    - 过期请求防护
  en:
    - svelte $effect
    - effect teardown
    - no derived state in effect
    - synchronous dependency tracking
    - external side effects
    - abort controller
---

## 正文规定

1. **仅在同步外部系统时使用 `$effect`**：`$effect` 仅在浏览器端运行（SSR 不执行），**必须仅用于**将响应式状态同步到 Svelte 之外的外部系统（原生 DOM 节点/Canvas、`ResizeObserver`/`IntersectionObserver`、定时器、浏览器事件监听、第三方图表/编辑器实例、基于参数变化的客户端异步拉取）。
2. **严禁用 `$effect` 同步可由 `$derived` 表达的状态**：
   - 不得声明一个多余的 `$state` 再在 `$effect` 中根据其他 `$state`/`$props` 赋值更新；
   - 由用户点击、输入提交等显式交互引发的业务操作（如提交表单、保存设置）应直接放在事件处理函数中执行，不得通过改写标记状态再由 `$effect` 间接监听触发。
   - 界定：异步请求的加载/结果/错误状态是外部系统同步的结果，可在 `$effect` 内写入（如正例的 `detail`/`loading`/`errorMessage`）；能由现有状态同步推导的值仍必须用 `$derived`，不得借此把派生镜像塞进 `$effect`。
3. **始终返回对称清理（Teardown）函数**：凡在 `$effect` 内部注册事件监听、定时器、观察者、第三方外部实例或发起异步请求，**必须**在 `$effect` 回调末尾 `return () => { ... }` 释放对应资源并中止未完成请求。Svelte 会在依赖变更重新运行 `$effect` 之前以及组件销毁时自动调用该清理函数。
4. **在同步执行阶段显式读取全部依赖**：`$effect` 只自动追踪**同步执行期间**读取的 Rune 状态；位于 `await` 之后或 `setTimeout`/事件回调内部首次读取的 `$state` 不会被注册为依赖。异步型 `$effect` 必须在函数体顶部同步捕获所需依赖，并在清理函数与提交点结合 `AbortController` 与局部 `cancelled` 标志防乱序写回（参见 `FE-ASYNC-001`）。

## 原因与典型错误后果

- **用 `$effect` 派生状态引发冗余调度与循环**：`$effect` 在 DOM 更新之后异步微任务阶段运行，用它把状态 A 同步给状态 B 会造成先渲染旧值再二次刷新的闪屏；一旦多个 `$effect` 互相修改彼此读取的状态，会直接触发 `effect_update_depth_exceeded` 死循环错误。
- **遗漏清理函数引发内存泄漏与旧请求覆盖**：未返回清理函数的监听器与定时器会随每次依赖更新不断叠加注册；未取消且未守卫的异步请求在用户快速切换选中项后会把过期数据写回当前视图。
- **在异步恢复后读取状态导致“依赖失灵”**：开发者将 `ruleId` 放到 `await getToken()` 之后才读取，结果当 `ruleId` 改变时 `$effect` 根本不会重新执行，页面长期停留在旧数据。

## 正例

下面是客户端按需加载的详情区。首次请求完成前显示“正在加载”，不能先显示“暂无数据”。这个接口约定成功响应必含一条匹配的记录，空对象走契约错误分支。若业务允许查无记录，应另设经过校验的空态。让清理函数从同步回调直接返回，异步工作放在回调内启动。

```svelte
<script lang="ts">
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

  let { ruleId, items }: { ruleId: string; items: readonly RuleDetail[] } = $props();

  let detail = $state<RuleDetail | null>(null);
  let loading = $state(true);
  let attempt = $state(0);
  let errorMessage = $state<string | null>(null);
  let containerEl = $state<HTMLElement | null>(null);
  let containerWidth = $state(0);

  // 合规一：纯派生直接用 $derived，绝不放进 $effect
  const totalCount = $derived(items.length);

  // 合规二：外部 ResizeObserver 同步并返回对称 teardown 清理函数
  $effect(() => {
    if (!containerEl || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) {
        containerWidth = Math.round(entry.contentRect.width);
      }
    });
    observer.observe(containerEl);

    return () => {
      observer.disconnect();
    };
  });

  // 合规三：在同步主体顶部读取依赖 ruleId，并通过 AbortController + cancelled 标志返回清理函数
  $effect(() => {
    const targetId = ruleId;
    void attempt; // 同步订阅重试次数，目标不变也能重新加载
    const controller = new AbortController();
    let cancelled = false;
    const timer = setTimeout(() => controller.abort(), 8_000);

    detail = null;
    loading = true;
    errorMessage = null;

    (async () => {
      try {
        const res = await fetch(`/api/rules/${encodeURIComponent(targetId)}`, {
          signal: controller.signal
        });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const raw: unknown = await res.json();
        if (cancelled) return;
        if (!isRuleDetail(raw, targetId)) {
          throw new Error('规则详情返回结构无效或与目标编号不匹配');
        }
        detail = raw;
      } catch {
        if (cancelled) return;
        errorMessage = controller.signal.aborted ? '加载超时' : '详情加载失败';
      } finally {
        clearTimeout(timer);
        if (!cancelled) {
          loading = false;
        }
      }
    })().catch(() => {
      if (!cancelled) {
        loading = false;
        errorMessage = '详情加载失败';
      }
    });

    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller.abort();
    };
  });
</script>

<section bind:this={containerEl} data-width={containerWidth}>
  <p>列表总数：{totalCount}</p>
  <p role="status">{loading ? '正在加载详情' : errorMessage ?? detail?.title}</p>
  <button type="button" aria-disabled={loading} onclick={() => {
    if (!loading) attempt += 1;
  }}>重新加载</button>
</section>
```

## 反例

```svelte
<script lang="ts">
  interface RuleDetail {
    readonly id: string;
    readonly title: string;
  }

  let { ruleId, items }: { ruleId: string; items: readonly RuleDetail[] } = $props();

  let totalCount = $state(0);
  let detail = $state<RuleDetail | null>(null);

  // 违规一：用 $effect 同步本可直接由 $derived 表达的派生状态
  $effect(() => {
    totalCount = items.length;
  });

  // 违规二：缺少清理函数导致监听与定时器不断叠加泄漏
  $effect(() => {
    const targetId = ruleId;
    window.addEventListener('resize', () => {
      console.info('resized', targetId);
    });
    window.setInterval(() => {
      console.info('poll', targetId);
    }, 3000);
  });

  // 违规三：在异步 await 之后才读取 ruleId（依赖丢失），且无取消与过期保护
  $effect(() => {
    void (async () => {
      await Promise.resolve();
      const res = await fetch(`/api/rules/${ruleId}`);
      detail = (await res.json()) as RuleDetail;
    })();
  });
</script>

<p>{totalCount} / {detail?.title}</p>
```

## 例外与不适用条件

- **DOM 提交前测量场景（`$effect.pre`）**：当必须在 DOM 更新前读取滚动偏移或元素高度时（例如消息流自动保持底部锚定），可使用 `$effect.pre`，但仍须遵守不用于派生状态与对称清理约束。
- **服务端渲染阶段**：`$effect` 仅在浏览器执行，在 SSR 阶段完全跳过；首屏 HTML 所需数据必须通过服务端加载层（如 SvelteKit `load`）准备，不能依赖 `$effect` 补救。

## 检查方式与覆盖边界

- 挂载后切换两次目标，每次等该轮 Effect 执行完再切换。触发一次外部事件，核对仅当前实例响应一次，卸载后响应零次。把目标读取移入事件回调再对照，此时目标变化本身不再触发该 Effect 重跑。额外验证请求失败后用键盘重试，加载期间保留按钮焦点，成功后不残留错误。
- **当前校验状态（`manual-only`）**：本仓库在隔离依赖子项目 `examples/svelte-kit/`（Svelte `5.61.1` + SvelteKit `3.5.2`）中通过 `svelte-check`、`eslint-plugin-svelte` 与 Chromium 实测验证 `$effect` 外部事件监听与清理返回函数；全仓基线仍以人工代码评审与行为测试验收为主。
- **下游工程补充手段与覆盖边界**：下游 Svelte 5 工程应结合组件测试与真实浏览器 Playwright 测试验证依赖快速切换时的过期请求阻断、无重复监听器注册以及组件卸载后的清理执行；静态规则难以全面识别间接派生赋值和异步依赖盲区，必须辅以人工评审。
