## Requirements

When one record renders multiple sibling nodes, set a stable, unique `:key` on the `<template v-for>` itself, taking a string or number (do not use a boolean/symbol as identity). See `FE-CMP-003` for the cross-framework rule on stable list identity; this rule is its Vue application. For a single-node loop, key that node. Do not use the reactive row object or an index that changes with sorting as the record's identity.

Prepare the visible records with a pure `computed` first, then hand them to the template. When selection switches frequently and a child only needs to know whether it itself is selected, derive a boolean per row in the parent to reduce prop changes received by unrelated rows.

## Rationale and typical failure consequences

When the list updates by position, the heading can correctly become another order number while the input content the browser retains still belongs to the previous order. Using the whole row object as the key loses all row instances when a refresh reconstructs the objects.

## Positive example

Each parcel has a fixed `parcelId`, and `PackingNote` maintains this packing note internally. The following is an excerpt: `visibleParcels`, `currentId`, and `PackingNote` are provided by the caller.

```vue
<template>
  <section aria-label="待发货">
    <template v-for="parcel in visibleParcels" :key="parcel.parcelId">
      <h3>{{ parcel.label }}</h3>
      <PackingNote :parcel-id="parcel.parcelId" :active="parcel.parcelId === currentId" />
    </template>
  </section>
</template>
```

待发货 means “Awaiting shipment.”

## Negative example

```vue
<template>
  <section aria-label="待发货">
    <template v-for="(parcel, index) in visibleParcels" :key="index">
      <h3>{{ parcel.label }}</h3>
      <PackingNote :parcel-id="parcel.parcelId" :active="parcel.parcelId === currentId" />
    </template>
  </section>
</template>
```

The section still has the accessible name 待发货 (awaiting shipment).

## Exceptions and non-applicability

Short text lists with fixed display, no interaction, and no temporary state may render by position. Preserving edits across pagination requires storing drafts separately. If a large list's bottleneck is total node count, stable props cannot reduce the node count; pagination or virtualization and their effects on focus and find-in-page need separate evaluation.

## Verification and coverage boundaries

Enter a note for the second parcel, then replace the list in reverse order with brand-new objects. Check that this parcel's ID, heading, note, and submission target still agree. Switch the current item within the same batch of data and judge from component update records whether optimization is worthwhile; do not declare jank from total row count alone. Static checks cover only the missing-key part: `vue/require-v-for-key` is enabled (coverage marked `partial`), and whether keys are stable and unique still relies on review.
