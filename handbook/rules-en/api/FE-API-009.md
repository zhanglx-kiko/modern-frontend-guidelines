## Requirements

An inspector is logging ten records in a basement car park where the signal comes and goes. If every entry spins and errors, they'll go back to paper. If the UI pretends things are saved while requests never left the phone, data vanishes silently. The offline queue exists for the honest middle state: store the write reliably, tell the user it hasn't synced yet, and when the network returns, send each item and check what actually happened.

1. **Persist first, send second; queued is not saved.** A queueable write goes into durable storage first (IndexedDB, in a browser), with at least: a client-generated operation ID that doubles as the idempotency key, the payload, the server version it was based on, a creation time, and a state. An in-memory array is not a queue — closing the page wipes it. The UI has to keep its story straight: pending, syncing, conflicted, and failed are different states, and "saved on this device, waiting to sync" must never be worded as "submitted".
2. **Not every write earns a place in the queue.** The prerequisites are a server idempotency contract (same key, same payload, applied once — see FE-API-002) and a way to look up by operation ID whether a given write took effect. Without both, automatic resending is a coin flip on duplicate records; keep a draft and let the user confirm manually instead. Irreversible operations like payments don't queue silently at all — offline means telling the user plainly that this can't be submitted right now.
3. **Trigger flushes from several directions; `navigator.onLine` is only a hint.** App startup, the `online` event, the page becoming visible again, and a manual "sync now" should all attempt a flush. `onLine` being true only means the device joined some network, not that your server is reachable — a router with no upstream connection still reports online. Use it to decide a flush is worth trying; the request result decides whether it worked. Background Sync is a welcome extra: register a sync and Chromium-based browsers will wake the Service Worker to send when connectivity returns, even with the page closed. But at verification time only Chromium implements it — Firefox and Safari don't — so the queue can't depend on it. It also carries no data, just the signal; the queue itself still lives in IndexedDB.
4. **Guard the flush against concurrency, reordering, and endless retries.** Only one flush runs at a time (across tabs, use Web Locks or an equivalent so two pages don't send the same entry). Operations on the same business object go in enqueue order; different objects can proceed independently. Sort failures into three buckets: transient ones (network errors, 5xx) retry with capped, jittered backoff — don't dump the whole backlog on the server the second connectivity returns; definite business rejections don't retry, they become a visible failed state the user can edit or discard; 409/412 conflicts mean the server version moved, so the entry becomes a conflict to present per FE-CMP-007, never an automatic overwrite. When the session expires (401), the whole queue pauses until sign-in; if a different account signs in, the previous account's entries must never be sent under the new identity (FE-API-005).
5. **When the outcome is unknown, reconcile before deciding to resend.** The dangerous moment is a request that went out and whose receipt never came back: the server may well have stored it. Mark the entry unknown, and on reconnect ask the server by operation ID first. Applied: clear the entry and update local state. Confirmed absent, with an idempotency contract in place: resend under the same operation ID. Can't tell: keep the entry and tell the user. Never mint a fresh ID and send it as a new operation — that's exactly where duplicate records come from.

## Rationale and typical failure consequences

The most common offline queue is an in-memory array plus an `online` listener that replays POSTs, and it's also the one behind most incidents: close the page and it's gone, open two tabs and entries send twice, lose a receipt and the resend creates a second identical inspection record that nobody can later tell apart from the first. Treating `onLine` as proof of connectivity flushes the queue into a dead Wi-Fi network and misreports every failure as a business rejection. Worst is the UI calling enqueue "saved successfully": the user walks away confident while the data sits on the phone, one cache-clear away from gone.

## Positive example

The entry state machine and flush skeleton, with storage and sending injected by the caller; the example only decides classification and ordering:

```ts
type OutboxEntry = {
  opId: string; // client-generated, doubles as idempotency key, never changes on resend
  aggregateId: string;
  payload: unknown;
  baseVersion: number;
  state: 'queued' | 'sending' | 'unknown' | 'conflict' | 'failed';
  attempts: number;
};

type SendResult =
  | { kind: 'confirmed' }
  | { kind: 'rejected'; message: string } // definite business rejection, no retry
  | { kind: 'conflict' } // 409/412, present as a conflict
  | { kind: 'auth-expired' } // 401, pause the whole queue
  | { kind: 'transient' } // network error / 5xx, back off and retry
  | { kind: 'unknown' }; // receipt lost, reconcile first

// reconcile(opId) asks the server by operation ID: 'applied' means it took
// effect, 'absent' means it definitely didn't, 'undecided' means we can't
// tell. Undecided entries stay queued; never resend under a fresh ID.
async function flushOutbox(deps: {
  loadQueued: () => Promise<OutboxEntry[]>;
  save: (entry: OutboxEntry) => Promise<void>;
  remove: (opId: string) => Promise<void>;
  send: (entry: OutboxEntry) => Promise<SendResult>;
  reconcile: (opId: string) => Promise<'applied' | 'absent' | 'undecided'>;
}): Promise<'drained' | 'paused-auth' | 'retry-later'> {
  const entries = await deps.loadQueued();
  for (const entry of entries) {
    if (entry.state === 'unknown') {
      const verdict = await deps.reconcile(entry.opId);
      if (verdict === 'applied') {
        await deps.remove(entry.opId);
        continue;
      }
      if (verdict === 'undecided') continue; // reconcile again next time, don't guess
      // 'absent' with an idempotency contract in place: resend under the same opId
      entry.state = 'queued';
    }
    entry.state = 'sending';
    entry.attempts += 1;
    await deps.save(entry);
    const result = await deps.send(entry);
    switch (result.kind) {
      case 'confirmed':
        await deps.remove(entry.opId);
        break;
      case 'rejected':
        entry.state = 'failed';
        await deps.save(entry);
        break;
      case 'conflict':
        entry.state = 'conflict';
        await deps.save(entry);
        break;
      case 'auth-expired':
        entry.state = 'queued';
        await deps.save(entry);
        return 'paused-auth'; // nothing behind it sends either, until sign-in
      case 'transient':
        entry.state = 'queued';
        await deps.save(entry);
        return 'retry-later'; // next trigger continues after backoff
      case 'unknown':
        entry.state = 'unknown';
        await deps.save(entry);
        break;
    }
  }
  return 'drained';
}
```

The caller owns the rest: write to IndexedDB before showing the entry as pending; flush on startup, `online`, visibility return, and manual sync, single-flight; register Background Sync where available as the page-closed fallback trigger.

## Negative example

```js
const pending = []; // memory only; closing the page loses everything
window.addEventListener('online', async () => {
  for (const item of pending.splice(0)) {
    // no operation ID, no reconciliation: a lost receipt means a duplicate record
    await fetch('/api/inspections', { method: 'POST', body: JSON.stringify(item) });
  }
  showToast('All saved'); // nobody checked whether anything actually landed
});
```

## Exceptions and non-applicability

Irreversible or strongly real-time writes — payments, charges, claiming scarce inventory — don't queue silently; offline means saying so and keeping the user's input. An endpoint with neither an idempotency contract nor a lookup-by-operation-ID must not be auto-resent from a queue. Sensitive payloads in the queue need retention limits, sign-out cleanup, and storage protection set by the business's security requirements, not left lying around in plaintext for sync convenience. Offline caching of read-only data is out of scope here.

## Verification and coverage boundaries

Enter a few records offline, close the page, reopen it: entries are still there, marked pending, and nothing claimed they were saved. Have the server store a write and then drop the receipt; on reconnect the entry should clear via reconciliation with exactly one record on the server. Expire the session mid-flush and confirm the queue pauses; sign in as someone else and confirm the old entries don't send. Force a version conflict and confirm the entry turns into a conflict instead of overwriting the newer server value.

This repository has no offline queue implementation or server idempotency contract, so persistence, backoff, and reconciliation behavior need integration verification in the target application. Background Sync support follows MDN as of the verification date; Firefox and Safari were not tested.
