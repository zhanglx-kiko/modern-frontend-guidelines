## Requirements

An inspector is logging ten records in a basement car park where the signal comes and goes. If every entry spins and errors, they'll go back to paper. If the UI pretends things are saved while requests never left the phone, data vanishes silently. The offline queue exists for the honest middle state: store the write reliably, tell the user it hasn't synced yet, and when the network returns, send each item and check what actually happened.

1. **Persist first, send second; queued is not saved.** A queueable write goes into durable storage first (IndexedDB, in a browser), with at least: a client-generated operation ID that doubles as the idempotency key (generated with something as strong as `crypto.randomUUID()`), the signed-in principal at enqueue time, the payload, the server version it was based on, a creation time, a monotonically increasing enqueue sequence number, and a state. `ownerId` is only a client-side guard against sending under the wrong account and is not an authorization credential. The server must independently authenticate the request and authorize access for that principal. The sequence number is not optional: durable storage returns entries in primary-key order, not enqueue order, so without it same-object ordering cannot be guaranteed. An in-memory array is not a queue — closing the page wipes it. The UI has to keep its story straight: pending, syncing, conflicted, and failed are different states, and "saved on this device, waiting to sync" must never be worded as "submitted".
2. **Not every write earns a place in the queue.** The prerequisites are a server idempotency contract (same key, same payload, applied once — see FE-API-002) and a way to look up by operation ID whether a given write took effect; both are required. Reconciliation alone is not enough: between "confirmed absent" and the original request landing late there is still a race, and resending can still duplicate. Missing either one, automatic resending is a coin flip on duplicate records; keep a draft and let the user confirm manually instead. Irreversible operations like payments don't queue silently at all — offline means telling the user plainly that this can't be submitted right now.
3. **Trigger flushes from several directions; `navigator.onLine` is only a hint.** App startup, the `online` event, the page becoming visible again, and a manual "sync now" should all attempt a flush. `onLine` being true only means the device joined some network, not that your server is reachable — a router with no upstream connection still reports online. Use it to decide a flush is worth trying; the request result decides whether it worked. Background Sync is a welcome extra: register a sync and Chromium-based browsers will wake the Service Worker to send when connectivity returns, even with the page closed. But at verification time only Chromium implements it — Firefox and Safari don't — so the queue can't depend on it. It also carries no data, just the signal; the queue itself still lives in IndexedDB.
4. **Guard the flush against concurrency, reordering, and endless retries.** Only one flush runs at a time (across tabs, use Web Locks or an equivalent so two pages don't send the same entry). Operations on the same business object go in enqueue sequence order, and while an earlier entry is unconfirmed (failed, conflicted, undecided) later entries for that object must not overtake it; different objects can proceed independently, and one object's transient failure blocks only its own group, not the rest. Sort failures into three buckets: transient ones (network errors, 5xx) retry with capped, jittered backoff — don't dump the whole backlog on the server the second connectivity returns; definite business rejections don't retry, they become a visible failed state the user can edit or discard; 409/412 conflicts mean the server version moved, so the entry becomes a conflict to present per FE-CMP-007, never an automatic overwrite. When the session expires (401), the whole queue pauses until sign-in; if a different account signs in, the previous account's entries must never be sent under the new identity (FE-API-005).
5. **When the outcome is unknown, reconcile before deciding to resend.** The dangerous moment is a request that went out and whose receipt never came back: the server may well have stored it. Mark the entry unknown; an entry left in "sending" because the page was killed or refreshed mid-send counts as unknown too — it is exactly the one whose receipt may have been lost, and must never be resent as if new. On reconnect ask the server by operation ID first. Applied: clear the entry and update local state. Confirmed absent, with an idempotency contract in place: resend under the same operation ID. Can't tell: keep the entry and tell the user. Never mint a fresh ID and send it as a new operation — that's exactly where duplicate records come from.

## Rationale and typical failure consequences

The most common offline queue is an in-memory array plus an `online` listener that replays POSTs, and it's also the one behind most incidents: close the page and it's gone, open two tabs and entries send twice, lose a receipt and the resend creates a second identical inspection record that nobody can later tell apart from the first. Treating `onLine` as proof of connectivity flushes the queue into a dead Wi-Fi network and misreports every failure as a business rejection. Worst is the UI calling enqueue "saved successfully": the user walks away confident while the data sits on the phone, one cache-clear away from gone.

## Positive example

`paused-auth` pauses the entire queue. Refund the attempt only when the API confirms via HTTP 401 that the request was never applied. The caller must suspend automatic triggers until the same account signs in again. If execution is uncertain, keep `unknown` and reconcile first.

The entry state machine and flush skeleton, with storage and sending injected by the caller; the example only decides classification and ordering:

```ts
type OutboxEntry = {
  opId: string; // client-generated (crypto.randomUUID()-grade), doubles as idempotency key, never changes on resend
  aggregateId: string;
  ownerId: string; // enqueue-time principal, only a client-side guard; the server independently checks authenticated authorization
  payload: unknown;
  baseVersion: number;
  createdAt: number;
  seq: number; // monotonically increasing enqueue sequence; sort by seq, not by opId primary-key order
  state: 'queued' | 'sending' | 'unknown' | 'conflict' | 'failed';
  attempts: number;
};

type SendResult =
  | { kind: 'confirmed' }
  | { kind: 'rejected'; message: string } // definite business rejection, no retry
  | { kind: 'conflict' } // 409/412, present as a conflict
  | { kind: 'auth-expired' } // 401 confirms the request was not applied. Pause until sign-in.
  | { kind: 'transient' } // network error / 5xx, back off and retry
  | { kind: 'unknown' }; // receipt lost, reconcile first

// reconcile(opId) asks the server by operation ID: 'applied' means it took
// effect, 'absent' means it definitely didn't, 'undecided' means we can't
// tell. Undecided entries stay unknown; never resend under a fresh ID.
// loadQueued returns every entry not yet cleared (including failed/conflict);
// this function sorts by seq and explicitly skips terminal states.
// currentOwnerId is the current signed-in principal; mismatched entries never send.
// A throwing send counts as a lost receipt (unknown), a throwing reconcile as
// undecided; a throwing save/remove propagates — the entry stays in sending and
// the next flush recovers through reconciliation instead of blindly resending.
async function flushOutbox(deps: {
  loadQueued: () => Promise<OutboxEntry[]>;
  save: (entry: OutboxEntry) => Promise<void>;
  remove: (opId: string) => Promise<void>;
  send: (entry: OutboxEntry) => Promise<SendResult>;
  reconcile: (opId: string) => Promise<'applied' | 'absent' | 'undecided'>;
  currentOwnerId: string; // client-side wrong-account guard; it cannot replace server authentication or authorization
  maxAttempts: number; // contract-defined attempt cap, runtime-validated as a positive safe integer
}): Promise<{
  status: 'drained' | 'partial' | 'paused-auth' | 'retry-later';
  remaining: number; // entries still queued after this flush; 0 when drained
}> {
  if (!Number.isSafeInteger(deps.maxAttempts) || deps.maxAttempts < 1) {
    throw new RangeError('maxAttempts must be a positive safe integer');
  }
  const entries = [...(await deps.loadQueued())].sort((a, b) => a.seq - b.seq);
  const blocked = new Set<string>(); // aggregates with an earlier entry still unconfirmed; later entries must not overtake it
  let remaining = 0;
  let retryLater = false;
  for (let i = 0; i < entries.length; i += 1) {
    const entry = entries[i];
    if (entry === undefined) {
      throw new Error(`loadQueued returned an invalid entry at index ${i}`);
    }
    if (blocked.has(entry.aggregateId)) {
      remaining += 1;
      continue;
    }
    if (entry.ownerId !== deps.currentOwnerId) {
      blocked.add(entry.aggregateId); // a previous account's entries never send under the new identity
      remaining += 1;
      continue;
    }
    if (entry.state === 'failed' || entry.state === 'conflict') {
      blocked.add(entry.aggregateId); // terminal states wait for the user; no automatic resend
      remaining += 1;
      continue;
    }
    if (entry.state === 'sending') {
      // Left over from a crash/refresh mid-send: it may already be stored, so reconcile first
      entry.state = 'unknown';
      await deps.save(entry);
    }
    if (entry.state === 'unknown') {
      let verdict: 'applied' | 'absent' | 'undecided';
      try {
        verdict = await deps.reconcile(entry.opId);
      } catch {
        verdict = 'undecided';
      }
      if (verdict === 'applied') {
        await deps.remove(entry.opId);
        continue;
      }
      if (verdict === 'undecided') {
        blocked.add(entry.aggregateId); // leave it for the next reconciliation; don't guess, and don't let later entries overtake
        remaining += 1;
        continue;
      }
      // 'absent' with an idempotency contract in place: back to queued, resent under the same opId
      entry.state = 'queued';
    }
    if (entry.attempts >= deps.maxAttempts) {
      entry.state = 'failed'; // attempts exhausted: surface as failed instead of retrying forever
      await deps.save(entry);
      blocked.add(entry.aggregateId);
      remaining += 1;
      continue;
    }
    entry.state = 'sending';
    entry.attempts += 1;
    await deps.save(entry);
    let result: SendResult;
    try {
      result = await deps.send(entry);
    } catch {
      result = { kind: 'unknown' }; // a throwing send cannot prove non-delivery; treat as unconfirmed
    }
    switch (result.kind) {
      case 'confirmed':
        await deps.remove(entry.opId);
        break;
      case 'rejected':
        entry.state = 'failed';
        await deps.save(entry);
        blocked.add(entry.aggregateId);
        remaining += 1;
        break;
      case 'conflict':
        entry.state = 'conflict';
        await deps.save(entry);
        blocked.add(entry.aggregateId);
        remaining += 1;
        break;
      case 'auth-expired':
        entry.attempts -= 1; // Preserve the previous attempt count for this unapplied request.
        entry.state = 'queued';
        await deps.save(entry);
        // An identity problem affects the whole queue: this entry and everything after it wait for sign-in
        return { status: 'paused-auth', remaining: remaining + (entries.length - i) };
      case 'transient':
        entry.state = entry.attempts >= deps.maxAttempts ? 'failed' : 'queued';
        await deps.save(entry);
        blocked.add(entry.aggregateId); // blocks only this aggregate; other objects continue
        remaining += 1;
        if (entry.state === 'queued') retryLater = true;
        break;
      case 'unknown':
        entry.state = 'unknown';
        await deps.save(entry);
        blocked.add(entry.aggregateId);
        remaining += 1;
        break;
    }
  }
  return {
    status: remaining === 0 ? 'drained' : retryLater ? 'retry-later' : 'partial',
    remaining
  };
}
```

The caller owns the rest: generate the opId, allocate the monotonic seq, and record ownerId and createdAt at enqueue time, writing to IndexedDB before showing the entry as pending; use ownerId only as a client-side wrong-account guard, while the server independently authenticates the principal and checks authorization; flush on startup, `online`, visibility return, and manual sync, single-flight (across tabs, guard with Web Locks); on `retry-later`, schedule the next flush with capped, jittered backoff instead of retrying immediately in a chain, and on `partial` show the remaining count honestly rather than claiming sync completed; register Background Sync where available as the page-closed fallback trigger.

## Negative example

```js
const pending = []; // memory only; closing the page loses everything
window.addEventListener('online', async () => {
  for (const item of pending.splice(0)) {
    // no operation ID, no reconciliation: a lost receipt means a duplicate record
    await fetch('/api/inspections', { method: 'POST', body: JSON.stringify(item) });
  }
  showToast('全部保存成功'); // The code never checks which changes reached the server.
});
```

全部保存成功 claims “All changes saved.”

## Exceptions and non-applicability

Irreversible or strongly real-time writes — payments, charges, claiming scarce inventory — don't queue silently; offline means saying so and keeping the user's input. An endpoint missing either an idempotency contract or a lookup-by-operation-ID must not be auto-resent from a queue. Sensitive payloads in the queue need retention limits, sign-out cleanup, and storage protection set by the business's security requirements, not left lying around in plaintext for sync convenience. Offline caching of read-only data is out of scope here.

## Verification and coverage boundaries

`tests/unit/doc-examples.test.ts` extracts `flushOutbox` from this example and uses an in-memory queue and simulated receipts to check retry limits, terminal states, sign-in recovery, reconciliation order and account filtering.

Enter a few records offline, close the page, reopen it: entries are still there, marked pending, and nothing claimed they were saved. Have the server store a write and then drop the receipt; on reconnect the entry should clear via reconciliation with exactly one record on the server. Expire the session mid-flush and confirm the queue pauses; sign in as someone else and confirm the old entries don't send. Force a version conflict and confirm the entry turns into a conflict instead of overwriting the newer server value.

This repository has no offline queue implementation or server idempotency contract, so persistence, backoff, and reconciliation behavior need integration verification in the target application. Background Sync support follows MDN as of the verification date; Firefox and Safari were not tested.
