## Requirements

For a page cached by `<KeepAlive>`, distinguish "the component is still in memory" from "the page is still visible". Listeners, polling, and subscriptions that serve only the currently visible page should start with `onActivated` and stop with `onDeactivated`. `onDeactivated` is also called on cache eviction/component unmount, so the same release logic covers both deactivation and removal; there is no need to release the same resource again in an unmount hook (release must be idempotent). Both starting and releasing must be safe to call repeatedly; do not create one copy on mount and another on activation.

If the subscription issues requests, deactivation must also invalidate the old batch: increment a generation counter on each activation and check at the response commit point that the generation has not changed. After reactivation, even if the filter conditions are the same, do not accept the previous late result merely because `active === true`.

## Rationale and typical failure consequences

After switching to another tab, the cached component may still not be unmounted. Releasing only on unmount lets the hidden page keep consuming resources, and returning to the page may pile new subscriptions on top of the old ones.

## Positive example

This component runs inside a `<KeepAlive>` cache, with `loadWidth` injected by the caller. On reactivation it reads the current width, listens for changes, and starts one asynchronous refresh; deactivation increments the generation so a late result is stopped by the generation guard at its commit point.

```vue
<script setup lang="ts">
import { onActivated, onDeactivated, ref } from 'vue';

const props = defineProps<{ loadWidth: () => Promise<number> }>();
const width = ref<number>();
let events: AbortController | undefined;
let generation = 0;

onActivated(() => {
  if (events) return;
  events = new AbortController();
  const current = ++generation;
  const measure = () => {
    width.value = window.innerWidth;
  };
  measure();
  window.addEventListener('resize', measure, { signal: events.signal });
  // The async batch carries its generation: a result arriving after deactivation is checked at the commit point, and a stale batch never writes its result back
  props
    .loadWidth()
    .then((loaded) => {
      if (current === generation) width.value = loaded;
    })
    .catch(() => {
      // A failed refresh keeps the current width; how the error is surfaced is up to the caller; do not silently change state here
    });
});

onDeactivated(() => {
  generation += 1; // Invalidate the in-flight batch; reactivation must not accept its late result just because the page is active again
  events?.abort();
  events = undefined;
});
</script>

<template>
  <p>视口宽度 {{ width ?? '待测量' }}</p>
</template>
```

视口宽度 means “Viewport width.” 待测量 means “Awaiting measurement.”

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

Ordinary pages not placed in a `<KeepAlive>` cache use mount and unmount hooks. `v-show` only toggles display state and cannot rely on activation hooks. If a task must keep running while hidden, an owner outside the page should maintain it and provide an unsubscribe interface.

## Verification and coverage boundaries

Observe the width value and request count in the test (`measure` is a local closure inside the activation callback, so its call count is not observable from outside). After first entry, switching out, and re-entering, change the window width and dispatch `resize` each time: the width should update, not update, then update; release a late asynchronous refresh during deactivation and the width must not be rewritten by the old batch. After exceeding cache capacity and evicting the page, dispatch again and the width should no longer change. The negative example still responds during deactivation and can cancel only the last listener.
