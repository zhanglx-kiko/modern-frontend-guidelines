## Requirements

First describe the required relationship with two real calls. For list lookup, the returned element should retain the input row's additional fields and allow not-found. Prefer letting the compiler infer types from arguments, constraining only the properties the algorithm actually reads.

If whatever return type the caller writes passes, check whether `as T` is masking the lack of a decoder. Complex conditional types and overloads are worth keeping only when they eliminate real errors and their error messages are understandable.

## Rationale and typical failure consequences

The same input can be arbitrarily declared as a user or an invoice; editor hints will look very precise, while genuinely missing properties can only be exposed at runtime.

## Positive example

```ts
export function findById<T extends { id: string }>(rows: readonly T[], id: string) {
  return rows.find((row) => row.id === id);
}
const row = findById([{ id: 'a', totalCents: 45 }], 'a');
export const amount = row?.totalCents; // number | undefined
```

## Negative example

```ts
function decode<T>(payload: unknown): T {
  return payload as T;
}
const row = decode<{ totalCents: number }>({ total: '45.00' });
row.totalCents.toFixed(2);
```

## Exceptions and non-applicability

Type factories or declaration files may need explicit type arguments. If the caller provides a parsing function or a value describing the structure, the return type can be inferred from it, and the runtime failure branch still needs verification.

## Verification and coverage boundaries

Call the positive example with an order row and a member row respectively and check that each one's fields are inferable. Passing a row without id should report a type error, and querying a nonexistent identifier should return undefined.

Generic complexity metrics cannot adjudicate API readability, and this repository sets no gate on generic nesting depth.
