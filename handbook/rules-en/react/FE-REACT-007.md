## Requirements

This rule is at the mandatory level: missing cleanup or an incomplete dependency array means leaks or stale closures, not a trade-off. Whether an Effect should exist at all (the motivation limit) is covered by the recommended-level `FE-REACT-003`; once you decide to write one, this rule must be satisfied.

1. **Declare a complete, honest dependency array**: all reactive values read in the Effect body (`props`, `state`, and variables and functions derived in the component body) **must** be truthfully listed in the dependency array. Do not suppress `react-hooks/exhaustive-deps` with `eslint-disable` to "make it run only once on mount"; if dependencies trigger unexpected re-runs, refactor by using functional updates `setState((prev) => ...)`, moving constants or pure functions out of the component, or declaring local functions inside the Effect. Non-reactive logic that only reads the latest value and must not trigger resubscription should, on React 19.2+, be extracted into `useEffectEvent` (an Effect Event): it reads the latest `props`/`state` when the Effect fires, is itself non-reactive, **must not be listed in the dependency array**, and may only be called from inside an Effect — not during rendering, not in event handlers, and not passed to other components or Hooks; versions before 19.2 do not have this API and still list every dependency. When adopting it, confirm the `eslint-plugin-react-hooks` version understands that Effect Events stay out of dependencies, so lint does not demand adding one back.
2. **Always return a symmetric cleanup function**: any `useEffect` that registers listeners, timers, observers, or third-party instances, or starts async requests, must return a cleanup function (`return () => { ... }`) that undoes the registration or blocks stale responses from writing back via `AbortController` or equivalent stale protection (such as a local `cancelled` flag) — either one suffices; prefer `AbortController` for requests, and use a generation/flag backstop for non-cancellable tasks (following `FE-ASYNC-001` and `FE-PERF-003` together).

## Rationale and typical failure consequences

- **Hidden dependencies cause stale closures**: deliberately trimming dependencies and suppressing the lint warning to "avoid re-runs" leaves callbacks holding stale `props`/`state` snapshots for a long time, submitting wrong data after the user switches filter conditions or accounts;
- **Missing cleanup causes leaks and races**: forgetting to remove `window` listeners, close `setInterval`, or abort old requests causes memory to keep growing after route switches and rapid parameter changes, and can even produce the serious race defect of an old interface arriving late and overwriting the current detail page.

## Positive example

```tsx
import { useEffect, useState } from 'react';

type Result = { status: 'loading' } | { status: 'ready'; title: string } | { status: 'error' };

function Detail({ ruleId }: { ruleId: string }) {
  const [result, setResult] = useState<Result>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  // Sync with an external network resource; declare the target ruleId and retry
  // count attempt in full, and clean up symmetrically via AbortController plus a
  // local cancelled flag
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

正在加载详情 means “Loading details.” If loading fails (详情加载失败), choose 重新加载 (reload).

Extracting non-reactive logic into an Effect Event (React 19.2+; `createConnection` / `showToast` are excerpted external-system and notification functions): `theme` is read at its latest value only when the connection succeeds and stays out of dependencies, so switching themes does not reconnect; `roomId` is a reactive dependency, and changing it cleans up and reconnects.

```tsx
// createConnection / showToast are stand-ins for external dependencies; swap in the real implementations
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
  }, [roomId]); // onConnected stays out of the deps: an Effect Event is non-reactive, and listing it would be wrong

  return <p>{roomId}</p>;
}
```

已连接 announces “Connected to” followed by the room ID.

## Negative example

```tsx
import { useEffect, useState } from 'react';

export function BadEffectPanel({ ruleId }: { ruleId: string }) {
  const [detail, setDetail] = useState<string | null>(null);

  // Violation: ruleId dependency omitted, no cleanup function, no stale-response guard
  useEffect(() => {
    fetch(`/api/rules/${ruleId}`)
      .then((res) => res.json())
      .then((data) => setDetail(String(data)));

    const timer = window.setInterval(() => {
      console.info('heartbeat', ruleId);
    }, 5000);
    // Violation: clearInterval(timer) is never returned, so the timer leaks indefinitely after unmount
    void timer;
  }, []);

  return <p>{detail}</p>;
}
```

## Exceptions and non-applicability

- **Layout synchronization scenarios**: when DOM layout dimensions must be read synchronously before browser paint to avoid visual jumps (such as measuring Tooltip positioning), `useLayoutEffect` may be used, but exhaustive dependencies and cleanup are still required; note that `useLayoutEffect` does not run during SSR, React warns when it is rendered on the server, and the first hydrated frame may jump in layout, so give the server first frame an acceptable placeholder (hydration determinism is covered by `FE-SSR-008`).
- **Dedicated custom Hook encapsulation**: Effects that talk to an external imperative library or data layer may be gathered into a dedicated custom Hook, with components consuming only its return value. Encapsulation just moves the code; exhaustive dependencies and symmetric cleanup still apply inside the Hook — wrapping an Effect must not hide the obligation.
- **Mature request-library alternative**: if a business project adopts TanStack Query, SWR, or meta-framework server data loading, prefer the framework layer's caching and cancellation mechanisms instead of hand-writing network-fetching `useEffect`s; hand-written Effects remain subject to this rule.

## Verification and coverage boundaries

- **Static check (`static`)**: this repository's `eslint.config.mjs` enables `eslint-plugin-react-hooks` 7.1.1 `react-hooks/exhaustive-deps: 'error'`, verified through positive/negative `.tsx` fixtures in `fixtures/lint/` and a production-path probe on `examples/react-next/src/components/RuleChecklistClient.tsx`. `error` means a missing dependency blocks CI, matching this rule's mandatory level; if it ever looks like a false positive, refactor the code instead of suppressing it with `eslint-disable`.
- **Real-browser sample and manual-review boundary (`browser` / `manual`)**: `scripts/verify-examples.mjs` runs the React 19 sample in real Chromium; static rules cannot verify whether async cleanup correctly defends against out-of-order write-back, so unit/browser timing tests and manual review are still required (no duplicate listeners across StrictMode mount-cleanup-remount, no stale overwrite on rapid parameter switches).
