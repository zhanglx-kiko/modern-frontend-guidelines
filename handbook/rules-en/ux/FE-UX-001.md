## Requirements

1. When a **recoverable error** occurs while the page loads an index or detail or submits a retryable operation (such as network interruption, timeout, temporary HTTP `500` / `503`):
   - **Preserve the current essential context**: preserve the keywords the user has entered, the active filter conditions, and the identifier of the target being viewed; do not reset the whole page or discard user input because of one loading failure;
   - **Provide a clear recovery entry**: directly in the error prompt area, provide a clickable, keyboard-operable "Retry" button (declaring `type="button"`), without requiring the user to refresh the whole browser page;
   - **Thoroughly eliminate the error state after successful retry**: after successful recovery, the error prompt and error styling must be cleared and the latest valid content displayed.
2. **Clearly distinguish "no matching results" from "request failed"**:
   - When there are no matching results, tell the user the current conditions hit no entries and provide adjustment entries such as "Clear filter conditions";
   - When the request fails, clearly state that a loading error occurred (distinguishing concise causes: network/HTTP/response body/data abnormality) and provide a "Retry" entry; do not falsely report "no data yet" when the request failed.

**First distinguish initial failure from refresh failure.** When a refresh fails under the same permissions and query, if reusing old data is allowed, clearly mark the last successful time, the failure prompt, and the retry entry. When the query or identity has changed, withdraw results that no longer apply; in particular, the previous account's data must not be reused.

## Rationale and typical failure consequences

If a frontend page handles all exceptions as "clear all state and show no data yet", or wipes away the query terms and filter conditions the user just entered after an error, it creates obvious experience and cognitive obstacles:

- the user mistakenly believes the target rule or business data truly does not exist, rather than the service being temporarily unavailable;
- after brief network jitter the user is forced to repeatedly re-enter filter conditions or manually refresh the whole page;
- after a successful retry the old red error bar still remains on the UI, leaving the user unable to judge whether the current data is trustworthy.

## Positive example

The example below is the target shape, simplifying the recovery logic of `examples/rule-explorer/src/view.ts` and `examples/rule-explorer/src/controller.ts` and omitting error-container reuse and styling. Note the field name differs from the current sample: its `ExplorerErrorState` has only `message`, sourced in part from raw `error.message`, so its publicness is not guaranteed by the type. Before adopting this example, produce a `publicMessage` containing only public copy in the adapter layer and update the type accordingly; do not copy the field name and expect it to compile as-is. Retry truly calls `controller.retrySelectedRule()` and attaches actual fallback handling for unexpected rejections; see `tests/unit/async-controller.test.ts` and `tests/e2e/rule-explorer.async.spec.ts` for full runtime verification:

```ts
// Minimal local types so this example stands alone; convert at the adapter layer
// when aligning with the current sample's field names (see the note above)
interface ExplorerState {
  query: string;
  levelFilter: string;
  selectedRuleId: string | null;
  detailError: { publicMessage?: string } | null;
}
interface RuleExplorerController {
  retrySelectedRule(): Promise<void>;
  getState(): ExplorerState;
  clearFilters(): void;
}

// 1. Detail-load failure branch: keep state.query, state.levelFilter, and state.selectedRuleId, and provide a keyboard-operable retry button
function renderDetailErrorPanel(
  container: HTMLElement,
  state: ExplorerState,
  controller: RuleExplorerController,
  detailHeading: HTMLElement,
  onUnexpectedError: (error: unknown, context: string) => void
): void {
  if (state.detailError === null) {
    container.hidden = true;
    container.replaceChildren();
    return;
  }

  container.hidden = false;
  const message = document.createElement('p');
  // Use only user-facing copy (consistent with the publicMessage rule in FE-UX-002/FE-UX-008); do not concatenate raw error information
  message.textContent = `加载规则详情失败：${state.detailError.publicMessage ?? '请稍后重试'}`;

  const retryBtn = document.createElement('button');
  retryBtn.type = 'button';
  retryBtn.textContent = '重试加载当前规则';
  retryBtn.addEventListener('click', () => {
    // Focus intent: move focus only if the user did not move it during the
    // retry. If they deliberately moved focus or clicked elsewhere while waiting,
    // the intent is cancelled and completion must not steal it back (FE-A11Y-001).
    let focusIntent = true;
    const cancelIntent = (event: Event): void => {
      if (event.target !== retryBtn) focusIntent = false;
    };
    document.addEventListener('focusin', cancelIntent);
    document.addEventListener('pointerdown', cancelIntent);
    controller
      .retrySelectedRule()
      .then(() => {
        if (!focusIntent) return;
        if (controller.getState().detailError === null) {
          // Retry succeeded and the error area is gone: move focus to the
          // detail heading with tabindex="-1".
          detailHeading.focus();
        } else {
          // Retry failed again: the error area re-rendered and the old button
          // was removed, so move focus to the new retry button instead of
          // letting it fall back to body with the removed button.
          const nextRetry = container.querySelector('button');
          if (nextRetry instanceof HTMLButtonElement) nextRetry.focus();
        }
      })
      .catch((error: unknown) => {
        onUnexpectedError(error, 'retry-detail');
      })
      .finally(() => {
        document.removeEventListener('focusin', cancelIntent);
        document.removeEventListener('pointerdown', cancelIntent);
      });
  });

  container.replaceChildren(message, retryBtn);
}

// 2. Handle the empty-result branch separately: show it only when the index is healthy and filteredRules is empty, with a way to reset the filters
function renderEmptyFilterResult(
  container: HTMLElement,
  controller: RuleExplorerController,
  searchInput: HTMLInputElement
): void {
  const hint = document.createElement('p');
  hint.textContent = '未找到符合当前检索与筛选条件的规则';

  const resetBtn = document.createElement('button');
  resetBtn.type = 'button';
  resetBtn.textContent = '清空筛选并恢复列表';
  resetBtn.addEventListener('click', () => {
    controller.clearFilters();
    // Move focus to the search box only because the user just activated this button and it disappears with the empty-result area;
    // programmatically clearing filters must not steal focus unconditionally (see FE-A11Y-001).
    searchInput.focus();
  });

  container.replaceChildren(hint, resetBtn);
}
```

The error starts with “Couldn’t load rule details” and defaults to “Try again later.” 重试加载当前规则 retries the current rule. When no rules match the search and filters, 清空筛选并恢复列表 clears the filters and restores the list.

## Negative example

```ts
// Violation: clearing the search box and selection state when the detail load fails, disguising the fault as "no results"
catch {
  state.query = '';
  state.levelFilter = 'ALL';
  state.selectedRuleId = null;
  state.rules = [];
  renderMessage('暂无符合条件的规则');
}
```

暂无符合条件的规则 means “No matching rules.”

## Exceptions and non-applicability

- Authentication challenges (`401`) and access refusals (`403`) are handled by separate routing; see `FE-API-005`. `404` may mean the resource was not found or the server is unwilling to disclose it, and permanent deletion cannot be asserted. `410` indicates the resource is no longer available and the situation is very likely permanent. Choose paths such as returning to a list according to permissions and contract.
- For funds/submission write interfaces without idempotency-key protection, a one-click blind retry should not be offered on timeout or unknown response; the operation outcome must be checked first.
- Sensitive input fields such as passwords, SMS verification codes, and private keys may be actively cleared after validation failure per security constraints, and should not remain in plaintext or be written to local storage for the sake of preserving context.

## Verification and coverage boundaries

Refresh from existing data to failure, then retry and obtain a legitimate empty array. Confirm the old rows, old total, and error are cleared together, the input is still there, and the user can reset conditions. If focus is moved away while waiting, after recovery it stays where the user chose.

- **Unit tests and browser tests (`unit` + `browser`)**: `tests/unit/async-controller.test.ts` and `tests/e2e/rule-explorer.async.spec.ts` inject failure responses and verify the search term, filter conditions, and selected rule are not lost, clicking or keyboard-triggering retry truly re-issues the request, and the error state is cleared after successful retry; `tests/e2e/rule-explorer.real.spec.ts` verifies empty-result and error-state wording and recovery entries are clearly distinguished.
- **Manual review boundary (`manual`)**: static tools cannot judge whether a class of interface error is suitable for retry or whether a field is sensitive; this must be confirmed item by item in requirements and code review.
