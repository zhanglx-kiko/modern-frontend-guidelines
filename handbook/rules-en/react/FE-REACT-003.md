## Requirements

This rule is at the recommended level: cleanup functions and dependency-array completeness are hard sub-items (missing them means leaks/stale closures), while the Effect-motivation limit (only sync external systems) is an advisory sub-item, weighed by scenario but with a statable reason.

1. **Strictly limit the motivation for `useEffect`**: write `useEffect` only when the component needs to stay in sync with an **external system** outside React (such as browser global events, timers, WebSocket, `IntersectionObserver`, third-party non-React DOM components, or network subscription/fetching based on current display parameters).
2. **Do not use `useEffect` in place of pure derived computation or event response**:
   - Values directly derivable from existing `props` and `state` should be computed directly during rendering (use `useMemo` when the cost is significant); do not maintain a redundant `state` and then sync-write it with `useEffect`;
   - Actions triggered by explicit interaction such as user clicks and submissions belong in the corresponding event handler; do not take the roundabout route of "change a state in the event -> listen to it in `useEffect` to send a request";
   - When switching the target entity requires resetting sub-form state, prefer resetting the instance by changing the child component `key`, rather than batch-resetting fields manually in `useEffect`.
3. **Declare a complete, honest dependency array**: all reactive values read in the Effect body (`props`, `state`, and variables and functions derived in the component body) **must** be truthfully listed in the dependency array. Do not suppress `react-hooks/exhaustive-deps` with `eslint-disable` to "make it run only once on mount"; if dependencies trigger unexpected re-runs, refactor by using functional updates `setState((prev) => ...)`, moving constants or pure functions out of the component, or declaring local functions inside the Effect. Non-reactive logic that only reads the latest value and must not trigger resubscription should, on React 19.2+, be extracted into `useEffectEvent` (an Effect Event): it reads the latest `props`/`state` when the Effect fires, is itself non-reactive, **must not be listed in the dependency array**, and may only be called from inside an Effect — not during rendering, not in event handlers, and not passed to other components or Hooks; versions before 19.2 do not have this API and still list every dependency. When adopting it, confirm the `eslint-plugin-react-hooks` version understands that Effect Events stay out of dependencies, so lint does not demand adding one back.
4. **Always return a symmetric cleanup function**: any `useEffect` that registers listeners, timers, observers, or third-party instances, or starts async requests, must return a cleanup function (`return () => { ... }`) that undoes the registration or blocks stale responses from writing back via `AbortController` or equivalent stale protection (such as a local `cancelled` flag) — either one suffices; prefer `AbortController` for requests, and use a generation/flag backstop for non-cancellable tasks (following `FE-ASYNC-001` and `FE-PERF-003` together).

## Rationale and typical failure consequences

In review, ask about the trigger first. Opening a detail link directly, clicking a search result, or using browser back all need to sync the current record. Only when the user confirms saving is a modification submitted. Triggering submission on "entering the edited state" means restoring a local draft may also unexpectedly send a write request.

- **Redundant state and double-render flicker**: syncing `props` into `state` in `useEffect` makes the component first commit a screen paint with old state, then immediately trigger a second re-render, causing visible flicker and amplifying cascading re-render chains;
- **Hidden dependencies causing stale closures**: deliberately trimming dependencies and suppressing lint warnings to "avoid re-runs" leaves callbacks holding expired `props`/`state` snapshots for a long time, submitting wrong data after the user switches filter conditions or accounts;
- **Missing cleanup causing leaks and races**: forgetting to remove `window` listeners, close `setInterval`, or abort old requests causes memory to keep growing after route switches and rapid parameter changes, and can even produce the serious race defect of an old interface arriving late and overwriting the current detail page.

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

  // Compliant point 1: compute the derived list directly during render, without a redundant useEffect + setState
  const visibleItems = items.filter((item) =>
    item.title.toLowerCase().includes(filterKeyword.trim().toLowerCase())
  );

  // Compliant point 2: synchronize the external browser resize event, with honest dependencies and a symmetric cleanup function returned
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
      <p>Matching items: {visibleItems.length}</p>
      <Detail key={ruleId} ruleId={ruleId} />
    </section>
  );
}

type Result = { status: 'loading' } | { status: 'ready'; detail: RuleDetail } | { status: 'error' };

function Detail({ ruleId }: { ruleId: string }) {
  const [result, setResult] = useState<Result>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  // Compliant point 3: synchronize an external network resource, fully declaring the target ruleId and retry count attempt, combining AbortController with a local cancelled flag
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
          throw new Error('Rule detail response has an invalid structure or mismatched ID');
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
        {result.status === 'loading' && 'Loading details'}
        {result.status === 'ready' && result.detail.title}
        {result.status === 'error' && 'Failed to load details; please reload'}
      </p>
      {/* aria-disabled rather than disabled: still focusable while loading so focus is not lost; the guard inside reload blocks the click.
          Do not copy this choice where true disabling (not focusable) is required */}
      <button type="button" aria-disabled={result.status === 'loading'} onClick={reload}>
        Reload
      </button>
    </>
  );
}
```

Extracting non-reactive logic into an Effect Event (React 19.2+; `createConnection` / `showToast` are excerpted external-system and notification functions): `theme` is read at its latest value only when the connection succeeds and stays out of the dependencies, so switching theme does not reconnect; `roomId` is a reactive dependency, and changing it cleans up and reconnects.

```tsx
import { useEffect, useEffectEvent } from 'react';

function ChatRoom({ roomId, theme }: { roomId: string; theme: string }) {
  const onConnected = useEffectEvent(() => {
    showToast(`Connected to ${roomId}`, theme);
  });

  useEffect(() => {
    const connection = createConnection(roomId);
    connection.on('connected', () => onConnected());
    connection.connect();
    return () => connection.disconnect();
  }, [roomId]); // onConnected is not a dependency: Effect Events are non-reactive, and listing one is wrong

  return <p>{roomId}</p>;
}
```

## Negative example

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

  // Violation 1: using useEffect to sync purely derived state, causing extra renders and a blank first-frame flash
  useEffect(() => {
    setVisibleItems(items.filter((item) => item.title.includes(filterKeyword)));
  }, [items, filterKeyword]);

  // Violation 2: missing the ruleId dependency, no cleanup function, and no guard against stale responses overwriting
  useEffect(() => {
    fetch(`/api/rules/${ruleId}`)
      .then((res) => res.json())
      .then((data: RuleDetail) => setDetail(data));

    const timer = window.setInterval(() => {
      console.info('heartbeat', ruleId);
    }, 5000);
    // Violation 3: no clearInterval(timer) returned; the timer leaks forever after unmount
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

## Exceptions and non-applicability

- **Layout synchronization scenarios**: when DOM layout dimensions must be read synchronously before browser paint to avoid visual jumps (such as measuring Tooltip positioning), `useLayoutEffect` may be used, but exhaustive dependencies and cleanup are still required; note that `useLayoutEffect` does not run during SSR, React warns when it is rendered on the server, and the first hydrated frame may jump in layout, so give the server first frame an acceptable placeholder.
- **Mature fetching library alternatives**: if the business project uses TanStack Query, SWR, or meta-framework server data loading, prefer the framework layer's caching and cancellation mechanisms; there is no need to hand-write network-request `useEffect`s again.
- **Recommended-level note**: this rule is rated "recommended", allowing redundant Effects to be removed stepwise during legacy-code refactoring transitions, but cleanup involving external subscriptions, timers, or async races in new code must not be omitted.

## Verification and coverage boundaries

- **Comparison test**. Open B directly, then switch from A to B and let A arrive late. Both paths show only a loading state before B succeeds; after B fails, retry with the keyboard and check button focus and error disappearance. When restoring a draft, switching theme, or navigating forward/back, count save requests; there should be zero. Separately compare SSR and hydration first frames on a narrow screen; measured values appear only after mount. The above are review steps for this section's positive example; sample tests only cover the sample itself.
- **Static check (`static`)**: this repository's `eslint.config.mjs` enables `eslint-plugin-react-hooks` 7.1.1 `react-hooks/exhaustive-deps: 'warn'` (consistent with this rule's recommended level), verified through positive/negative `.tsx` fixtures in `fixtures/lint/` and a production-path probe on `examples/react-next/src/components/RuleChecklistClient.tsx`. `warn` means CI does not block and the hard sub-requirements have no gate strength: this repository relies on review to clear warnings, and downstream projects that want dependency completeness as a hard gate should raise it to `error` and state the recommended-level positioning clearly — `warn` does not mean ignorable.
- **Real-browser sample and manual review boundaries (`browser` / `manual`)**: `scripts/verify-examples.mjs` runs the React 19 sample in real Chromium; static rules cannot identify "redundant Effects replaceable by render-phase derivation", nor verify whether out-of-order write-backs are correctly defended after async cleanup, so unit/browser timing tests and manual review are still required.
