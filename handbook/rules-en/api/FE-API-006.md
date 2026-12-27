## Requirements

Before sending, freeze the business ID, operation type, version, and this request's identifier. When one entity can appear multiple times in the same batch, assign each item an independent operation identifier. Pair responses by the original identifier; never infer results from array order, the current page, or records still checked.

1. Items explicitly successful update to the authoritative state and leave the pending set. Items explicitly not executed show the reason and, after correction, are retried according to permission.
2. Items still being processed keep their task ID and a way to check their status. Missing results, conflicting receipts for the same item, and transport interruption must all keep a way to reconcile them and must not be lumped into blindly retryable failures. On finding an unrelated identifier, refuse to update current data with it and report a contract violation.
3. Summary counts must add up to the original submission count. After returning to the list or refreshing, results should still be findable by task identifier — not just a transient "processed successfully" toast.

## Rationale and typical failure consequences

Approve ten items: eight complete, one is rejected, one is still queued. If the page only checks HTTP success, the user misses the pending item. If it offers "retry all", the eight completed items may run again.

## Positive example

The example below handles only receipts whose types, status enum, and task ownership have already been validated (`status` enum validation is done before the call and is not repeated inside the function; integration must guarantee this precondition). `operationIds` are this batch's non-duplicated operation identifiers (when the same entity appears multiple times, each item gets an independent identifier; do not pass entity IDs, which would collapse the Map). Duplicate receipts always go to manual or server reconciliation; unrelated identifiers are flagged as contract violations while the rest of the reconciliation result is kept, not discarded as a whole batch.

```js
function reconcile(operationIds, receipts) {
  const result = new Map(operationIds.map((id) => [id, 'unknown']));
  const seen = new Set();
  const contractAnomalies = [];
  for (const { id, status } of receipts) {
    if (!result.has(id)) {
      // Unrelated identifier: mark a contract anomaly and keep the rest of the reconciliation result; confirmed successes can still be shown
      contractAnomalies.push(id);
      continue;
    }
    result.set(id, seen.has(id) ? 'unknown' : status);
    seen.add(id);
  }
  // Summary reconciliation: the counts must sum to the original submission count
  const counts = {};
  for (const status of result.values()) counts[status] = (counts[status] ?? 0) + 1;
  const total = Object.values(counts).reduce((sum, n) => sum + n, 0);
  if (total !== operationIds.length) throw new Error('对账汇总与提交数不一致');
  return { result, counts, contractAnomalies };
}
```

The error says the reconciliation total differs from the number of operations submitted.

## Negative example

```js
// Receipts come back in a different order than the list, and a missing receipt counts as failure — an invitation to approve twice.
const retry = visibleRows.filter((row, i) => !results[i]?.success);
await approveAgain(retry);
```

## Exceptions and non-applicability

A genuinely all-or-nothing transaction can be confirmed as a whole batch. If only a task ID or a success total is returned, do not guess whether a given row succeeded; obtain the details or refresh records with authoritative state before allowing follow-up operations.

## Verification and coverage boundaries

Submit A, B, and C; return C successful, A explicitly rejected, and omit B. Only correcting A should be allowed, B stays pending verification, and C is not sent again. Then make two A receipts conflict and check A also moves to verification. During integration, compare against the final records and the actual side-effect count.
