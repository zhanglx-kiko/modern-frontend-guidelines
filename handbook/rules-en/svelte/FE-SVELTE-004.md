## Requirements

In Runes components, mark fields the parent truly needs kept in sync as `$bindable`. The parent connects the editable draft value with `bind:`. Actions such as cancel, apply, or send go to the owner through callbacks, avoiding the child directly rewriting the business object saved by the parent.

## Rationale and typical failure consequences

A child binding an ordinary object property to an input looks like merely editing a local form, but may change the shared reactive proxy. After closing the dialog the list has already changed and cannot be restored from the original record.

## Positive example

The parent passes `<NameField bind:value={draftName} oncancel={restoreSavedName} />` (the parent's `draftName` must be declared with `$state` for the binding to write back), and `restoreSavedName` only reassigns the saved name to the draft.

```svelte
<script lang="ts">
  type Props = { value: string; oncancel: () => void };
  let { value = $bindable(), oncancel }: Props = $props();
</script>

<!-- UI text kept verbatim: 收货人 "Recipient"; 取消修改 "Cancel changes" -->
<label>收货人<input bind:value /></label>
<button type="button" onclick={oncancel}>取消修改</button>
```

## Negative example

```svelte
<script lang="ts">
  let { saved }: { saved: { name: string } } = $props();
</script>

<!-- 收货人 "Recipient" -->
<label>收货人<input bind:value={saved.name} /></label>
```

## Exceptions and non-applicability

The code examples target Svelte 5 Runes. If the parent must validate whether to accept each new value, ordinary props with callbacks suffice. Shared editing models should also declare which fields are modified by whom.

## Verification and coverage boundaries

Render the list and edit box simultaneously. After typing a new name, assert the parent draft changed while the original name and list did not move. After cancelling, the box restores with zero save requests. Edit another record; the previous one is unaffected. Compiling without warnings does not prove cancellation works.
