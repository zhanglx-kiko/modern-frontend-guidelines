## Requirements

Before claiming strict type checking covers an entry point, confirm that the file is within the scope of the actual `tsc -p` project or framework checker. Check the inherited `strict` and `strictNullChecks`, and separately check `noUncheckedIndexedAccess`. This repository's root `tsconfig.json` already declares `strict: true` and `noUncheckedIndexedAccess: true` (`strictNullChecks` is included in the `strict` family), but its `include` does not cover the react-next / vue-nuxt samples, so it cannot serve as configuration evidence for them; each sample stands on its own `tsconfig` (react-next, for example, already carries `strict` and `noUncheckedIndexedAccess`). The third item still cannot be inferred from `strict` alone, and checking should take the final options and file list output by `tsc -p <project> --showConfig` as authoritative.

Branch first on values that may be missing, and validate the actual node type when necessary. Before using an external string to look up a property on an ordinary object, check that it is an own property first; keys such as `toString` and `constructor` otherwise resolve to prototype members, and a nullish fallback does not prevent that. Using `!`, `as`, or a query method's generic parameter in place of existence and shape checks is forbidden. When the current node is needed after an asynchronous boundary, re-query it or check its mount ownership.

## Rationale and typical failure consequences

After a redesign, "Retry" changes from a button into a link, yet `querySelector<HTMLButtonElement>()!` still compiles. Writing `disabled` may merely add an ordinary attribute to the link, and the user can still activate it.

## Positive example

```ts
export function disableRetry(root: ParentNode) {
  const node = root.querySelector('[data-retry]');
  // A cross-window (iframe) node needs its own window's constructor; the current window's HTMLButtonElement test would be false
  const view = node?.ownerDocument.defaultView;
  if (!view || !(node instanceof view.HTMLButtonElement)) throw new Error('缺少重试按钮');
  node.disabled = true;
}

// Index reads: under noUncheckedIndexedAccess the result includes undefined, so branch first
export function firstTotal(rows: readonly { totalCents: number }[]): number {
  const first = rows[0];
  if (first === undefined) throw new Error('缺少首行');
  return first.totalCents;
}
export function labelFor(labels: Record<string, string>, key: string): string {
  // Check own properties first: for 'toString'/'constructor', labels[key] reads a prototype
  // function that ?? cannot catch
  const label = Object.hasOwn(labels, key) ? labels[key] : undefined;
  return label ?? key;
}
```

The errors report a missing retry button or a missing first row.

## Negative example

```ts
export function disableRetry(root: ParentNode) {
  root.querySelector<HTMLButtonElement>('[data-retry]')!.disabled = true;
}
export function firstTotal(rows: readonly { totalCents: number }[]): number {
  return rows[0]!.totalCents; // Throws at runtime on an empty array, while the type claims a value always exists
}
```

## Exceptions and non-applicability

Invariants strictly guaranteed by the template within the same document may be handled centrally. When it truly cannot be expressed through control flow, state the source of the guarantee for the assertion and prove the precondition with a template-change test. Cross-window nodes require the corresponding window's constructor.

## Verification and coverage boundaries

Use `tsc -p tsconfig.app.json --showConfig` to check the target files and options. Insert a button, a link, and an empty container respectively; only the button may be disabled, and the other two must report a structural error.

This repository's type gate covers the files specified by configuration and does not validate all templates and assertion preconditions.

- **Static checks (`static`, `partial`)**: `@typescript-eslint/no-non-null-assertion` is enabled for application source (rule-explorer and react-next), Vue script blocks, and fixtures, and is explicitly off for tests — non-null assertions in `tests/` are mostly fixture preconditions and would only flood the output. A genuinely checkable precondition is registered with a reasoned `eslint-disable`. `as` assertions and `tsconfig` coverage cannot be checked; paired fixtures are in `fixtures/lint/`.
