## Requirements

If button availability, preview, and final submission depend on the same condition, extract a read-only judgment. Inputs that change the result, such as time and a permission snapshot, are explicitly provided by the caller. A judgment function should not clear a draft, send a request, consume a quota, or pop up a notification.

Put writes at an entry point with clear intent. If a write already has a success receipt, a subsequent list-refresh failure retries only the read. For a timeout of the write itself, verify the result per `FE-API-002`.

## Rationale and typical failure consequences

Both rendering and form validation may execute many times. Putting a deduction into `canReserve` means opening the preview may exhaust the stock. Wrapping the write and the refresh into the same layer of failure prompt guides the user to place a duplicate order.

## Positive example

```ts
export function canReserve(remaining: number, amount: number) {
  return Number.isSafeInteger(amount) && amount > 0 && amount <= remaining;
}

// The caller already limits concurrency per FE-API-002; reserve settles only on confirmed success.
export async function reserveAndRefresh(
  reserve: () => Promise<string>,
  reload: () => Promise<void>
) {
  const receipt = await reserve();
  try {
    await reload();
    return { receipt, stale: false };
  } catch {
    return { receipt, stale: true }; // Show the receipt and offer "Refresh list" (the retained UI label)
  }
}
```

## Negative example

```ts
function canReserve(stock: { remaining: number }, amount: number) {
  if (stock.remaining < amount) return false;
  stock.remaining -= amount; // Deducts every time the button state is evaluated
  return true;
}
```

## Exceptions and non-applicability

The same operation may be completed within one short function. When reading and writing really do need to be linked, execute them inside the command and mark the effect, avoiding separate implementations at multiple entry points.

## Verification and coverage boundaries

Run preview and validation consecutively; the stock should remain unchanged. Let the refresh fail after the write succeeds, then click recovery; the write should still have happened only once.

This repository does not automatically determine whether a business function writes; callers and actual side effects need to be traced.
