## Requirements

For a page cached by `<KeepAlive>`, distinguish "the component is still in memory" from "the page is still visible". Listeners, polling, and subscriptions that serve only the currently visible page should start with `onActivated` and stop with `onDeactivated`. `onDeactivated` is also called on cache eviction/component unmount, so the same release logic covers both deactivation and removal; there is no need to release the same resource again in an unmount hook (release must be idempotent). Both starting and releasing must be safe to call repeatedly; do not create one copy on mount and another on activation.

If the subscription issues requests, deactivation must also invalidate the old batch. After reactivation, even if the filter conditions are the same, do not accept the previous late result merely because `active === true`.

## Rationale and typical failure consequences

After switching to another tab, the cached component may still not be unmounted. Releasing only on unmount lets the hidden page keep consuming resources, and returning to the page may stack new subscriptions on top.

## Positive example

This component runs in a cache tree. On reactivation it reads the current width first, then listens for changes.

```vue
<script setup lang="ts">
import { onActivated, onDeactivated, ref } from 'vue';

const width = ref<number>();
let events: AbortController | undefined;

onActivated(() => {
  if (events) return;
  events = new AbortController();
  const measure = () => {
    width.value = window.innerWidth;
  };
  measure();
  window.addEventListener('resize', measure, { signal: events.signal });
});

onDeactivated(() => {
  events?.abort();
  events = undefined;
});
</script>

<template>
  <p>视口宽度 {{ width ?? '待测量' }}</p>
</template>
```

## Negative example

```vue
<script setup lang="ts">
import { onActivated, onUnmounted, ref } from 'vue';

const width = ref<number>();
let last: AbortController | undefined;
onActivated(() => {
  last = new AbortController();
  window.addEventListener(
    'resize',
    () => {
      width.value = window.innerWidth;
    },
    { signal: last.signal }
  );
});
onUnmounted(() => last?.abort());
</script>
```

## Exceptions and non-applicability

Ordinary pages not placed in a cache tree use mount and unmount hooks. `v-show` only toggles display state and cannot rely on activation hooks. If a task must keep running while hidden, an owner outside the page should maintain it and provide an unsubscribe interface.

## Verification and coverage boundaries

Count `measure` calls in the test. Dispatch one `resize` each after first entry, switching out, and re-entering, counting only the event-caused increment each time; they should be 1, 0, 1 in order. After exceeding cache capacity and evicting the page, dispatch again; it should be 0. The negative example still responds during deactivation and can cancel only the last listener.
