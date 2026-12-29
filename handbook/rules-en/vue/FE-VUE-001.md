## Requirements

1. **Keep `computed` getters pure and side-effect free**:
   - The computation function of `computed()` must only return a derived value from the reactive dependencies it reads. Issuing network requests, modifying the DOM, triggering events, or modifying other `ref`/`reactive` state inside it is **strictly forbidden**;
   - Calling in-place mutation methods (such as `.sort()`, `.reverse()`, `.splice()`, `.push()`) on dependency arrays or objects inside `computed()` is **strictly forbidden**; when sorting or reversing is needed, compute a new array from a shallow copy first (such as `[...props.rules].sort(...)`).
2. **Do not modify `props` directly in child components**:
   - A child component must not reassign `props.foo`, nor **directly modify nested properties inside an object/array prop** (including binding `v-model` directly to `props.filter.keyword`);
   - When a child needs to edit object data from the parent, the editing state must be reported up through a controlled callback, or explicitly copied locally as draft state and dispatched to the parent as a new object after confirmation.
3. **Declare the upward contract explicitly with typed `defineEmits` (or `defineModel`)**: every state-change intent a child sends to its parent must declare the event name and payload type through `defineEmits<{ ... }>()`; controlled input components with natural two-way binding semantics may use the Vue 3.4+ `defineModel()` macro instead of hand-written `modelValue` + `update:modelValue` boilerplate. IME composition rule (same as `FE-CMP-002` and `FE-REACT-005`): the parent must not transform input per keystroke (such as trim/uppercase) and write it back; apply transforms on blur or submit. When external sync is truly needed, the component tracks composition state, does not write back into the input during composition, and syncs the latest external value after composition ends.

## Rationale and typical failure consequences

Vue's `computed` uses **lazy evaluation with dependency caching**: the getter re-runs only when a depended-on reactive source changes and someone reads the computed property. Burying state writes or async side effects in `computed` causes:

- **completely unpredictable execution timing**: a piece of business logic fires unexpectedly because the template happens to render that field, or a developer views the value once in devtools;
- **infinite recomputation or view lag**: calling `props.items.sort()` in place may reorder the parent's reactive array, dragging other views along with it;
- **loss of state ownership**: a child quietly rewriting `props.filter.keyword` does not immediately trigger a JS error (since it modifies a field inside an object reference), but the parent's state mutates without receiving any event, and the child's unsaved changes may even be overwritten when the parent passes a new object reference.

## Positive example

```vue
<script setup lang="ts">
import { computed } from 'vue';

interface RuleItem {
  readonly id: string;
  readonly title: string;
  readonly priority: number;
}

const props = defineProps<{
  rules: readonly RuleItem[];
  keyword: string;
}>();

const emit = defineEmits<{
  'update:keyword': [value: string];
  select: [ruleId: string];
}>();

// Compliant: sort and filter an immutable copy; do not modify props.rules or write external state
const sortedFilteredRules = computed<readonly RuleItem[]>(() => {
  const normalized = props.keyword.trim().toLowerCase();
  return props.rules
    .filter((item) => item.title.toLowerCase().includes(normalized))
    .sort((a, b) => a.priority - b.priority);
});

// The parent must not transform each keystroke and write it back after update:keyword (write-back during composition breaks the IME); defer the transformation to blur/submit
function handleKeywordInput(event: Event): void {
  if (event.target instanceof HTMLInputElement) {
    emit('update:keyword', event.target.value);
  }
}
</script>

<template>
  <section>
    <label>关键字<input type="search" :value="props.keyword" @input="handleKeywordInput" /></label>
    <ul>
      <li v-for="rule in sortedFilteredRules" :key="rule.id">
        <button type="button" @click="emit('select', rule.id)">
          {{ rule.title }}
        </button>
      </li>
    </ul>
  </section>
</template>
```

关键字 labels the keyword field.

## Negative example

```vue
<script setup lang="ts">
import { computed, ref } from 'vue';

interface MutableFilter {
  keyword: string;
}

interface MutableRuleItem {
  id: string;
  title: string;
  priority: number;
}

const props = defineProps<{
  rules: MutableRuleItem[];
  filter: MutableFilter;
}>();

const lastCount = ref(0);

const brokenSortedRules = computed(() => {
  // Violation 1: sorting props.rules in place mutates the parent's reactive array
  const sorted = props.rules.sort((a, b) => a.priority - b.priority);

  // Violation 2: modifying external reactive state inside a computed getter, creating hidden side effects
  lastCount.value = sorted.length;

  return sorted.filter((item) => item.title.includes(props.filter.keyword));
});

function clearFilterBroken(): void {
  // Violation 3: directly modifying inner properties of a parent-passed object, bypassing one-way data flow and the emits contract
  props.filter.keyword = '';
}
</script>

<template>
  <div>
    <!-- Violation 4: v-model bound directly to a nested props field, implicitly mutating parent state behind its back -->
    <input v-model="props.filter.keyword" type="search" />
    <button type="button" @click="clearFilterBroken">清空（共 {{ lastCount }} 项）</button>
    <p>{{ brokenSortedRules.length }}</p>
  </div>
</template>
```

The button says “Clear” and shows the total item count.

## Exceptions and non-applicability

- **Writable computed properties**: when a controlled model value needs splitting into a formatted view and deserialized writes (for example comma-separated tag input), `computed({ get, set })` is allowed, but `get` must still be a pure function and `set` may update only through `emit` or a clearly owned state source.
- **The `defineModel()` macro**: `defineModel()` is available from Vue 3.4+ (this chapter's examples follow 3.5.x). It returns a writable ModelRef whose assignment syncs the parent through an `update:*` event; using it to declare controlled two-way binding does not violate unidirectional data flow, because underneath it still follows the protocol of `props` down and events up (it is not a read-only prop).
- **Performance-sensitive local temporary collections**: assembly operations on a local `Map`/`Set`/array newly created inside `computed` are local pure computation and are not subject to the in-place mutation ban.

## Verification and coverage boundaries

- **Static checking (`static`)**: this repository's `eslint.config.mjs` integrates `eslint-plugin-vue` 10.13.0 and `vue-eslint-parser` 10.5.1, and enables `vue/no-side-effects-in-computed-properties: 'error'`, `vue/no-mutating-props: 'error'`, and `vue/no-async-in-computed-properties: 'error'`. The checks are continuously verified through three pairs of positive/negative `.vue` fixtures under `fixtures/lint/` and checks of the `examples/vue-nuxt/` production path.
- **Real-browser example and manual review boundary (`browser` / `manual`)**: `scripts/verify-examples.mjs` runs the Vue 3.5 + Nuxt 4.7 example in real Chromium and performs strict `vue-tsc` type checking; the static plugin has difficulty tracing deeply nested object props modified indirectly after being passed into external utility functions, and cannot identify helper methods with hidden side effects called inside `computed`, so unit tests and code review have to catch what it misses.
