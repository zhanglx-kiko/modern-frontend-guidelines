## Requirements

Assign each file to be uploaded a local item identifier and a current attempt identifier. Show queued, transferring, server-processing, and available states. State how transfer progress is implemented: `fetch` upload progress support is limited, so when real progress is needed use `XMLHttpRequest` upload progress or a streaming request body (and probe support); when unsupported, degrade to an indeterminate progress indicator — do not fabricate a percentage. Distinguish failures the user can fix, failures that can resume, and failures that need verification first. Never use the file name as the sole key, and do not treat finishing reading the local file or send progress reaching 100% as the file being available.

- For requests handing native browser `FormData` straight to `fetch`, let the browser generate the `Content-Type` including the boundary. When reusing a JSON request wrapper, check it does not forcibly write a default JSON request header.
- A `202` or having received all chunks alone cannot confirm storage. Save the task ID and query by deadline, backoff, and cancellation conventions until a matching file identifier and available state are obtained. When submitting the business form, re-check attachment ownership.
- Removing or re-uploading invalidates only the corresponding attempt. After aborting the local wait, verify whether the remote side is still processing, and cancel the task or clean up the unassociated file per the protocol. See `FE-SEC-005` for file content and authorization checks.

## Rationale and typical failure consequences

A user selects two invoices with the same name in a row, and the first scans more slowly. Writing back by name overwrites the second. When the user then deletes the first, the real association and the page display may already be reversed.

## Positive example

```js
// upload handles deadlines, status, and receipt validation at the request layer, returning an accepted or available object.
const data = new FormData();
data.append('attachment', file, file.name);
let receipt;
try {
  receipt = await upload(data, attempt.signal);
} catch (error) {
  // Timed out or disconnected, yet the server may have accepted it: outcome unconfirmed — verify by task/attempt ID; don't call it a failure or blindly re-upload
  // Reconciliation failing must not mask the original error: swallow its failure, keep the unconfirmed state, verify again later
  try {
    if (attempts.get(rowId) === attempt) {
      showUncertain(rowId, attempt.id);
      await reconcileUploadByAttempt(attempt.id);
    } else {
      // Superseded by a newer attempt: an orphaned remote object may be left behind and still has to be checked and cleaned up
      await reconcileDetachedAttempt(attempt.id);
    }
  } catch {
    // Incomplete reconciliation does not change the unconfirmed verdict; the original error still throws
  }
  throw error;
}
if (attempts.get(rowId) === attempt) {
  showReceipt(rowId, receipt);
} else {
  // Hand it to the task manager to reconcile the orphaned object; do not stuff the old file back into the form.
  await reconcileDetachedUpload(receipt);
}
```

## Negative example

```js
const body = new FormData();
body.append('attachment', file);
await fetch('/attachments', {
  method: 'POST',
  headers: { 'Content-Type': 'multipart/form-data' }, // no actual boundary parameter
  body
});
rows[file.name].state = 'ready'; // marked ready even on HTTP failure or while the scan is still pending
```

## Exceptions and non-applicability

Pre-signed direct upload may require a specified media type and raw bytes. Products allowing submission of "pending scan" attachments should block treating them as available files in later flows and provide a replacement entry point after processing failure.

## Verification and coverage boundaries

Upload same-named files with different contents in parallel, revoke one midway, and re-select. Let the old receipt arrive last, and have the other item move from accepted to scan-failed. Check each item's state, the business save payload, the server's actual associations, and unreferenced-object reclamation. Testing only the file picker is not enough to confirm upload success.
