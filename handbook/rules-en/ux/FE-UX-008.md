## Requirements

Decide feedback from the current task and confirmed facts. First entry, waiting for a response, receiving valid results, empty results, loading failure, and retry recovery may all show zero rows, but the allowed next steps differ.

- Before a query has been issued, prompt for the necessary conditions. When there are no records for the first time, offer usable create or import entries only to users with permission. When filtering yields no results, keep the conditions and offer adjusting or clearing them.
- While waiting, let the user know which region is updating and keep unrelated actions available. When progress cannot be measured, do not invent a percentage. A partial failure affects only its region, and necessary failure information stays visible until the user acts or it recovers.
- On success, let the user find the new record, changed fields, or available file. When a background task has just been accepted, provide a path to view progress; announcing it as already completed is forbidden. After recovery, clear stale errors, busy states, and invalid actions, and do not grab back focus the user has moved away.

## Rationale and typical failure consequences

After filtering, the server denies access, yet the page shows an empty list and "Create your first one". That misleads the user into creating duplicates and may also expose an entry that should not be offered at all.

## Positive example

The example below only decides the status prompt for a read-only list. `next` is the adapted contract: AIP-158 natively uses an empty `next_page_token` to signal the end; after validation by the FE-API-003 adapter layer, `next` is a non-empty continuation token, or `null` or omitted at the end, and the positive example does not consume the native empty-string token directly. `firstPage` means this request starts from the beginning of the query. Only when the first request has reached the end with no records can the whole query be judged to have no results. The actual recovery button is decided by page permissions and error classification.

```html
<p role="status" id="list-status"></p>
<button type="button" id="list-retry" hidden>重试查询</button>
```

重试查询 means “Retry query.”

```js
function describeList(state, reportUnknown = () => {}) {
  if (state.kind === 'idle') return '请选择账期';
  if (state.kind === 'loading') return '正在查询账单…';
  // Fall back when publicMessage is missing or empty; never show the user `undefined`
  if (state.kind === 'error')
    return state.publicMessage?.trim() ? state.publicMessage : '加载失败，请重试查询';
  if (state.kind !== 'loaded') {
    reportUnknown(state.kind); // show a fallback message and report it (injected by the caller, deduplicated); never throw while rendering
    return '状态暂时无法确认，请重试';
  }
  if (state.rows.length) return '本页显示 ' + state.rows.length + ' 笔';
  if (state.next != null) return '本页暂无账单，可继续加载';
  if (!state.firstPage) return '本页没有更多账单';
  return state.filtered ? '当前条件没有匹配的账单' : '本账期还没有账单';
}

// Minimal mounting: the message goes into the role="status" region, and failure also offers a recovery action
function renderListStatus(output, retryButton, state, reportUnknown) {
  output.textContent = describeList(state, reportUnknown);
  retryButton.hidden = state.kind !== 'error' && ['idle', 'loading', 'loaded'].includes(state.kind);
}
```

The prompts ask the user to select a billing period, wait while bills load, or retry a failed query or unknown status. A successful query reports how many bills appear on this page. The empty messages distinguish “You can load more,” “No more bills on this page,” “No bills match the filters,” and “No bills yet this period.”

## Negative example

```js
const rows = await loadBills().catch(() => []);
message.textContent = rows.length ? '成功' : '暂无数据';
```

成功 means “Success.” 暂无数据 means “No data.”

## Exceptions and non-applicability

Fixed explanations and immediate local computation need no simulated waiting state. Refresh-failure scenarios allowed to reuse old results mark the data timestamp per `FE-UX-001` and must not present old content as the current result.

## Verification and coverage boundaries

Unit tests check, with and without filter conditions, an empty first page, an empty page with a token, and a subsequent empty last page. Business acceptance testing then walks through "not queried → waiting → no matches → results after clearing → refresh failure → retry recovery". Also test permission denial and delayed tasks. At each step check the data, counts, status prompt, actually available actions, and focus. Static screenshots cannot verify recovery actions.
