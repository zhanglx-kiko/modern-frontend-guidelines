## Requirements

When the input should sync with the parent form on every change, give each named model a contract-conforming initial value in the parent. The child uses a same-named `defineModel`, or explicitly declares a same-named prop and `update:` event. Edit identifiers with leading zeros, such as postal codes and product codes, as strings. When clearing, pass back the agreed empty value, and leave conversion to the interface representation to the submission layer.

Controls that need preview before confirmation should store temporary input independently and submit it with an explicit confirmation event. Do not two-way-bind the whole record and then modify nested fields directly. See `FE-CMP-004` for the cross-framework rule on controlled values, initial values, and drafts; the default-value drift in this rule is its Vue form.

Do not take modifiers for granted: on native elements Vue applies `.trim` / `.number` / `.lazy` automatically; on a component (such as `v-model:code.trim`) the modifiers are only delivered to the child — the second return value of `defineModel` is the modifiers object (for example `const [code, codeModifiers] = defineModel('code', { set: (v) => (codeModifiers.trim ? v.trim() : v) })`), and nothing happens unless the child implements them; `.lazy` on a component likewise does not automatically switch sync timing to `change` — the child decides when to emit. State in the component contract which modifiers are supported, so parents do not assume unsupported ones already work.

## Rationale and typical failure consequences

After the child fills in a default postal code, the UI looks filled while the parent may still hold `undefined`. If the user saves without touching the control, the submitted value does not match the text in front of them.

## Positive example

The parent page defines the empty string as not yet filled.

```vue
<!-- AddressForm.vue -->
<script setup lang="ts">
import { ref } from 'vue';
import PostalField from './PostalField.vue';

const postalCode = ref('');
</script>

<template>
  <PostalField v-model:code="postalCode" />
</template>
```

The child component `PostalField.vue` requires the caller to pass `code`.

```vue
<script setup lang="ts">
const code = defineModel<string>('code', { required: true });
</script>

<template>
  <label>邮编<input v-model="code" autocomplete="postal-code" /></label>
</template>
```

邮编 labels the postal code field.

## Negative example

The parent instead uses `ref<string>()` and the child supplies a default of its own. Before the first submission there is no `update:code` event at all.

```vue
<script setup lang="ts">
const code = defineModel<string>('code', { default: '00100' });
</script>

<template>
  <label>邮编<input v-model="code" /></label>
</template>
```

The field label is 邮编 (postal code).

## Exceptions and non-applicability

Before Vue 3.4, declare the pair with `defineProps` and `defineEmits`. A purely presentational default hint that the parent form neither reads nor submits may use placeholder copy and should not count as a filled value.

## Verification and coverage boundaries

On the create page, submit without entering anything and check the parent is empty and validates by the rules. On the edit page, backfill `00100` and confirm the leading zeros are still there. After clearing, check the parent received an empty string, and that refilling it triggers no extra save. The current example does not run this set of parent-child model tests.
