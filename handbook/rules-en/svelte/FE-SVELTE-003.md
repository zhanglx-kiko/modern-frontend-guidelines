## Requirements

For collections with local editing or focus, use a keyed `{#each}`. When refresh creates new objects, prefer strings or numbers stable across refreshes. For a single area that truly needs a fresh instance initialized, use `{#key}` to scope the recreation.

Switching attachment preview should not clear the whole document. If the previewer itself allows editing, save or confirm per the leave policy first, then update the selected identifier.

## Rationale and typical failure consequences

An unkeyed loop updates by position; after deleting the first item, its local note may be left with the second item. Conversely, wrapping the whole list in the current preview ID destroys all row instances on every switch.

## Positive example

Attachment notes belong to row instances. The previewer recreates only when the attachment changes and releases the object URL it created on destruction.

```svelte
{#each files as file (file.id)}
  <AttachmentNote {file} />
{/each}

{#if selected}
  {#key selected.id}
    <Preview file={selected} />
  {/key}
{/if}
```

## Negative example

```svelte
{#key selected?.id}
  {#each files as file}
    <AttachmentNote {file} />
  {/each}
{/key}
```

## Exceptions and non-applicability

Repeated placeholder elements without local state may use an unkeyed loop. When the previewer can correctly update from new props and clean up old resources, reuse the instance directly.

## Verification and coverage boundaries

Edit A's note, reorder, then replace it with a new object with the same ID, then switch preview from A to B. Check the note still belongs to A, the row did not remount, and the old previewer released once. If only the attachment name changes, the previewer should not be recreated. Record instances and resources in the actual component. The Svelte subproject statically checks missing `each` keys with `svelte/require-each-key`, with positive/negative fixtures under `fixtures/lint/`.
