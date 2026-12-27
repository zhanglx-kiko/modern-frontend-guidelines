## Requirements

Before executing an irreversible action or one that affects others, the user must be able to check the objects, count, and impact. Show distinguishable names and necessary identifiers, and make clear whether it can be recovered. After confirmation, submit the checked objects and versions; if the scope or version changes, stop and re-confirm. Showing a click, acceptance, or unknown outcome as completed is forbidden.

If you promise "undo", the business outcome must be recoverable within the stated window. Assess the window length with WCAG 2.2.1 (time limits adjustable/extendable) as a reference — whether undo windows fall under it is disputed and the criterion has exceptions such as essential timing, so do not treat 2.2.1 as the direct test for undo deadlines. As an engineering matter, do not give an undo window that is too short and cannot be extended. Let the user find the entry by keyboard, give them a real chance to act, and keep an entry in history where needed. Undo can also fail; after failure, keep the authoritative state visible, explain why, and say what to do next. External notifications, payments, or permission consequences that cannot be undone must be explained in advance.

For WCAG 2.2 AA acceptance criteria, submissions covered by 3.3.4 must provide at least one safeguard: reversible, checked with input errors correctable, or reviewed, confirmed, and modifiable before final submission.

## Rationale and typical failure consequences

Removing a row from a local array and putting it back proves nothing about whether the server restored the record. Seeing "undone", the user stops trying to fix things.

## Positive example

```html
<dialog aria-labelledby="delete-title" aria-describedby="consequence">
  <h2 id="delete-title">Permanently delete department “West” (D-17)?</h2>
  <p id="consequence">Its 4 assignment rules will be deleted with it. This cannot be undone.</p>
  <button type="button" autofocus>Cancel</button>
  <button type="button">Permanently delete West</button>
</dialog>
```

This fragment only illustrates the confirmation content. Actual modal interaction follows `FE-A11Y-001`. The server rechecks permissions and whether the dependency count changed, and only removes the record after receiving the confirmation receipt.

## Negative example

```js
// Reporting success before the delete request completes, with undo changing only local data.
startDeletion(row.id);
removeFromView(row);
toast('Deleted', { undo: () => insertIntoView(row) });
```

## Exceptions and non-applicability

When moving an item to a recoverable trash, it may execute directly with recovery offered; permanently emptying it needs a separate risk assessment. Do not add repeated confirmation to every low-risk toggle.

## Verification and coverage boundaries

Change the dependency count during confirmation and verify the original request cannot proceed with deletion. Separately make deletion succeed, be rejected, and have an unknown outcome, and make undo succeed, expire, and lack permission. After refresh, check that the authoritative record, related objects, and page messaging agrees. Real business testing cannot be replaced by a dialog screenshot.
