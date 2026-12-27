## Requirements

This rule is at the recommended level: the Effect-motivation limit (sync external systems only) is weighed per scenario, but you must be able to explain why. Cleanup and dependency-array completeness are mandatory under `FE-REACT-007` and are not within this rule's trade-off scope.

1. **Strictly limit the motivation for `useEffect`**: write `useEffect` only when the component needs to stay in sync with an **external system** outside React (such as browser global events, timers, WebSocket, `IntersectionObserver`, third-party non-React DOM components, or network subscription/fetching based on current display parameters).
2. **Do not use `useEffect` in place of pure derived computation or event response**:
   - Values directly derivable from existing `props` and `state` should be computed directly during rendering (use `useMemo` when the cost is significant); do not maintain a redundant `state` and then sync-write it with `useEffect`;
   - Actions triggered by explicit interaction such as user clicks and submissions belong in the corresponding event handler; do not take the roundabout route of "change a state in the event -> listen to it in `useEffect` to send a request";
   - When switching the target entity requires resetting sub-form state, prefer resetting the instance by changing the child component `key`, rather than batch-resetting fields manually in `useEffect`.

## Rationale and typical failure consequences

In review, ask about the trigger first. Opening a detail link directly, clicking a search result, or using browser back all need to sync the current record. Only when the user confirms saving is a modification submitted. Triggering submission on "entering the edited state" means restoring a local draft may also unexpectedly send a write request.

- **Events detouring through state**: replacing event handling with "change state -> Effect observes -> send request" lets non-submit actions such as restoring a draft or switching themes trigger write requests unexpectedly;
- **Redundant state and double-render flicker**: syncing `props` into `state` in `useEffect` makes the component first commit a screen paint with old state, then immediately trigger a second re-render, causing visible flicker and amplifying cascading re-render chains;

## Positive example

Keep the list and viewport listener in the outer layer (for external mutable values such as viewport width, the official recommendation is subscribing with `useSyncExternalStore`; syncing with an Effect in the example below is an acceptable simplification; hand-written fetch has no cache deduplication, and shared server data should go through a query cache layer, see `FE-CMP-005`). Put the `key` on the detail subtree that resets when the record switches, avoiding painting the old record first and waiting for an Effect to clear it. If the subtree also contains an unsubmitted draft, retain it or confirm discarding it per business agreement first; do not silently discard it by changing the key.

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
  // Neither SSR nor the first hydration frame outputs a guessed width; measure only after mounting.
  const [viewportWidth, setViewportWidth] = useState<number>();

  // Compliant 1: compute the derived list directly during render, without a redundant useEffect + setState
  const visibleItems = items.filter((item) =>
    item.title.toLowerCase().includes(filterKeyword.trim().toLowerCase())
  );

  // Compliant 2: sync with the browser's external resize event; the dependency list is honest and cleanup mirrors setup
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

  // Compliant 3: sync with an external network resource; declare the target ruleId and retry count attempt in full, and combine AbortController with a local cancelled flag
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
      {/* aria-disabled rather than disabled: still focusable while loading so focus is not lost; the guard inside reload blocks the click.
          Do not copy this choice where true disabling (not focusable) is required */}
      <button type="button" aria-disabled={result.status === 'loading'} onClick={reload}>
        重新加载
      </button>
    </>
  );
}
```

匹配条目 shows the number of matches. Validation rejects malformed details or a mismatched ID. The panel shows 正在加载详情 (loading details) or 详情加载失败，请重新加载 (couldn’t load details, please reload). 重新加载 means “Reload.”

## Negative example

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

  // Violation 1: synchronizing purely derived state with useEffect, causing extra renders and first-frame blank flicker
  useEffect(() => {
    setVisibleItems(items.filter((item) => item.includes(filterKeyword)));
  }, [items, filterKeyword]);

  // Violation 2: a user action is routed through state for an Effect to execute;
  // non-submit paths such as restoring a draft may also trigger saving by mistake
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

保存 means “Save.”

## Exceptions and non-applicability

- **Layout synchronization scenarios**: when DOM layout dimensions must be read synchronously before browser paint to avoid visual jumps (such as measuring Tooltip positioning), `useLayoutEffect` may be used (dependencies and cleanup are covered by `FE-REACT-007`); note that `useLayoutEffect` does not run during SSR, React warns when it is rendered on the server, and the first hydrated frame may jump in layout, so give the server first frame an acceptable placeholder.
- **Mature fetching library alternatives**: if the business project uses TanStack Query, SWR, or meta-framework server data loading, prefer the framework layer's caching and cancellation mechanisms; there is no need to hand-write network-request `useEffect`s again.
- **Recommended-level note**: this rule is graded "recommended" and redundant Effects in legacy code may be removed in stages during refactoring; but exhaustive dependencies and symmetric cleanup are mandatory (`FE-REACT-007`) and must not be omitted on the strength of this rule's level.

## Verification and coverage boundaries

- **Comparison test**. Open B directly, then switch from A to B and let A arrive late. Both paths show only a loading state before B succeeds; after B fails, retry with the keyboard and check button focus and error disappearance. When restoring a draft, switching theme, or navigating forward/back, count save requests; there should be zero. Separately compare SSR and hydration first frames on a narrow screen; measured values appear only after mount. The above are review steps for this section's positive example; sample tests only cover the sample itself.
- **Static slice (`static`, `partial`, `warn`)**: `react-hooks/no-deriving-state-in-effects` warns when props/state-derived values are synced into state via an Effect, with paired fixtures in `fixtures/lint/`; hits are confirmed in review (switch to render-time derivation or a key reset). Other redundant Effects such as "an event detouring through state" still need manual review, and dependency completeness is covered by the `exhaustive-deps` slice in `FE-REACT-007`.
