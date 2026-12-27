## Requirements

Shared modules should, as far as possible, only declare types, constants, and functions at the top level. Resources that depend on the DOM, a session, or a page instance are started by the consumer when that environment is ready, and the consumer keeps the corresponding disposer. When one initialization involves multiple resources, a failure in a later step must also release the parts already acquired.

Check the entire dependency chain of static imports. Checking for a browser environment only before calling a function does not stop an imported module from accessing `window` at evaluation time.

## Rationale and typical failure consequences

Before the page has even mounted, a test that merely imports a utility has already registered a global listener. After a route change, the old callback holds a stale object. Conversely, re-entering the page cannot rely on the same module being re-evaluated each time to restore a disposed listener.

## Positive example

```js
// host is restricted to window-like objects (with innerWidth and a resize event);
// for element-size listening use ResizeObserver instead; never pass an element as host.
export function watchViewport(host, update) {
  const controller = new AbortController();
  host.addEventListener('resize', () => update(host.innerWidth), {
    signal: controller.signal
  });
  return () => controller.abort();
}

// Multi-resource initialization: if a later step fails, release what was already acquired
// in reverse order, leaving no half-initialized state. The release function is idempotent:
// repeated calls release only once, and one throwing dispose does not skip the rest.
export function startSessionResources(openSocket, startTimer) {
  const disposers = [];
  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    const errors = [];
    for (const dispose of [...disposers].reverse()) {
      try {
        dispose();
      } catch (error) {
        errors.push(error);
      }
    }
    if (errors.length > 0) throw new AggregateError(errors, '释放资源失败');
  };
  try {
    disposers.push(openSocket());
    disposers.push(startTimer());
  } catch (error) {
    try {
      release();
    } catch (releaseError) {
      console.error('回滚释放失败', releaseError); // Placeholder: replace with controlled reporting; do not mask the original error
    }
    throw error;
  }
  return release;
}
```

The errors distinguish “Failed to release resources” from “Cleanup failed during rollback.”

## Negative example

```js
export let width = window.innerWidth;
window.addEventListener('resize', () => {
  width = window.innerWidth;
});
```

## Exceptions and non-applicability

The application entry may take on explicit global initialization. For example, an environment shim that must load before other modules must state its host, import order, and duplicate-loading strategy.

## Verification and coverage boundaries

Importing the positive example in an environment without window should not fail. Start it twice, dispose one instance, then trigger resize; only the other instance should respond. After all are disposed, nothing should respond.

This repository has no tool that automatically detects side effects in arbitrary import chains; verify in the target host.
