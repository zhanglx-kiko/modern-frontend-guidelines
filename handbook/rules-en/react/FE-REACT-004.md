## Requirements

Editable sibling rows must use stable, unique record identifiers. Define row components outside the parent component to keep the component type stable. When a row contains multiple controls, put the `key` on the component directly returned by `map` or on an explicit `Fragment`. Local state that needs resetting when the record switches should be confined to the corresponding subtree.

First decide whether a draft may disappear with its row. Paging or filtering removes rows from the tree. Drafts that need to be recovered should be stored in advance, by record identifier, at an upper layer that stays mounted, or saved or confirmed before leaving. React 19.2+ offers another state-preserving path: `<Activity mode="hidden">` keeps a hidden subtree's state and DOM while unmounting its Effects, then restores the state and recreates the Effects when it becomes visible again — a good fit for tabs or steps the user will probably revisit. It is not persistence: the hidden subtree still holds memory and renders at low priority, and Effect cleanup still has to be correct.

## Rationale and typical failure consequences

Reusing by position leaves product A's note with newly inserted product B. Redeclaring the row component on every parent render changes the type even if the key is unchanged. Repeated remounting while typing can lose the caret and unsubmitted values.

## Positive example

Sorting happens only within the current list here. The SKU is a unique, immutable inventory number.

```tsx
import { useState } from 'react';

function Note({ sku }: { sku: string }) {
  const [text, setText] = useState('');
  return (
    <label>
      {sku} 备注
      <input value={text} onChange={(event) => setText(event.target.value)} />
    </label>
  );
}

export function PriceNotes({ skus }: { skus: readonly string[] }) {
  // This component provides the list-container semantics (or note that the caller provides them); do not return just a bare array
  return (
    <ul>
      {skus.map((sku) => (
        <li key={sku}>
          <Note sku={sku} />
        </li>
      ))}
    </ul>
  );
}
```

Each field label pairs the SKU with 备注 (note).

## Negative example

The same row component is reused by index (the `Note` definition carries over from the positive example). After inserting a new product before the first row, the old note stays in the first position.

```tsx
function PriceNotes({ skus }: { skus: readonly string[] }) {
  return skus.map((sku, index) => <Note key={index} sku={sku} />);
}
```

## Exceptions and non-applicability

Seven fixed display positions from Monday to Sunday may be represented by position. When one record appears twice at once with independent drafts, use the row instance's persistent identifier. Keys need only be unique among siblings; state cannot be transferred between two parents via the same key.

## Verification and coverage boundaries

Type "price to confirm" in row A, insert B before it, then reverse the order. Check that A still shows that text and B is empty. Change an unrelated parent setting and verify the input node was not replaced. Then filter A out and restore it, judging by the prior business agreement whether it should be cleared or recovered (for lifting drafts up and versioning, see `FE-CMP-004`; for list identity criteria, see `FE-CMP-003`). These operations need verifying in the business component. Lints such as `react/jsx-key` and `react/no-array-index-key` can statically block some missing-key/index-key cases, but this repository has not yet registered a checker and paired fixtures for this rule, so coverage is marked `manual-only`, to become `partial` after registration. Ask two more questions when checking: does the draft disappear with its row, get lifted up, or stay via Activity, and where is that agreement written; after filtering out and restoring, is it cleared or recovered as agreed.
