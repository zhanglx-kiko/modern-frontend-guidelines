## Requirements

When generating, completing, or redesigning a front-end user interface, an AI Coding Agent must deliver a complete implementation that is **genuinely runnable, complete in its state handling, keyboard-reachable, and restrained in copy**:

1. **No dead buttons or fake saves**:
   - Every button, form submission, filter, reset, and close control presented in the interface must lead to a verifiable result. First check native default behavior, delegated handlers, and framework actions; do not conclude solely from an element having no explicit event attribute. **Do not deliver dead buttons with no handler bound, an empty function `() => {}`, only a `console.log`, or forever stuck at `TODO`**;
   - Write operations such as save, submit, and delete may be reported as successful only after a real asynchronous request or persistence returns a successful result. An optimistic interface must distinguish pending confirmation, rejected, and unknown outcome; **strictly do not pop up a "Saved successfully" notice without initiating a real request or while ignoring a failure response**. If a feature currently has no backend or data-source support, do not render a button that pretends to work.
2. **Fully cover the five interface states**:
   - For flows involving data fetching, filtering, or asynchronous submission, check the five states item by item, fully implement every state and transition the flow can actually reach, and explain non-applicable items:
     - **Loading**: clearly indicate loading is in progress, preventing duplicate mistaken submission or feedback-free freezing;
     - **Ready**: accurately present the target data and primary operations;
     - **Empty**: distinguish "no matching results under the current conditions" from "there is no data yet", and provide clear guidance such as clearing filters or creating new;
     - **Error**: clearly state a summary of the failure reason, do not disguise it as an empty list, and preserve necessary input/filter context as far as possible;
     - **Recovery**: provide a retry or condition-reset button that does not require refreshing the whole page, and thoroughly clear the old error notice after successful recovery.
3. **Built-in basic keyboard accessibility and reasonable focus**:
   - Core interactions prefer native `<button type="submit|button|reset">`, `<a href>`, and form controls with explicitly associated `<label>`s, ensuring natural `Tab` navigation, `Enter`/`Space` activation, no keyboard traps, and a visible `:focus-visible` focus outline;
   - Choose `role="status"`, `role="alert"`, or equivalent semantics by urgency to expose asynchronous loading, save results, and error notices, and state updates must not gratuitously preempt the focus the user is typing or browsing with.
4. **Keep copy functional, not decorative**:
   - UI copy serves only clear tasks, field meanings, operation consequences, state changes, and error recovery;
   - Delete piled-up marketing slogans, repetitive subtitles, meaningless badges, and "congratulations/ultimate experience" filler; do not mask poor layout or vague button naming by continually appending lengthy explanatory text.

5. **Distinguish real results from demo data**. When an API is not connected, clearly label the sample source, covered branches, and missing capabilities. After a request failure, do not backfill fixed rankings, inventory, or transaction records to pass off as real-time results. A demo switch must not quietly change the production environment's failure path. Show states only when the task has the corresponding state; for example, a single save need not fabricate an "empty list", and recovery can be the action of returning from error to loading and then entering the ready or empty state.
6. **Review comments must give the operation and consequence**. For example, "at 320 pixels the confirm button is covered and unreachable by keyboard" is reproducible. A mere preference for another card style should be listed as a suggestion. Check existing components, themes, and mobile constraints, and retain necessary units, fees, risks, and undo conditions.

## Rationale and typical failure consequences

The most common quality trap in AI interface generation is "looks good at first glance, collapses on use":

- The interface is full of buttons such as "Export CSV", "Save preferences", and "Advanced filters" that do nothing when clicked, or clicking "Save" uses `setTimeout` to fake success and all data is lost after refreshing the page;
- Only the "happy path" when data returns normally is implemented; once the API returns an empty array or `500`, the page either goes blank with an error or is permanently stuck on a skeleton screen with no retry entry point;
- Using `<div onClick>` to stand in for buttons and disabling the focus border makes operation completely impossible for keyboard and assistive-technology users; at the same time, large amounts of hollow decorative copy stuffed around the form dilute key error information and operation-consequence notices.

## Positive example

A single read-only task search demonstrates the five states. When calling `mountSearch`, pass a query function that returns validated responses, sets a timeout, and rejects on failure, returning an array of title strings. The timeout is the injected function's caller contract: the component sets no timeout of its own, so a query that never settles holds the in-flight lock forever and leaves the UI in its loading state — the integrator must guarantee timeout rejection and must not pass in a request with no timeout. The component reuses the input and status area in place, and calls the returned cleanup function when the page unmounts. See `FE-API-002` for write receipts and duplicate prevention.

```html
<!-- Visible text kept verbatim from the Chinese original: "Task name" / "Search" / "Clear filters" / "Retry search" -->
<form id="tasks">
  <label for="term">任务名称</label>
  <input id="term" type="search" />
  <button type="submit" id="submit">查询</button>
  <button type="button" id="reset" hidden>清空筛选</button>
  <button type="button" id="retry" hidden>重试查询</button>
</form>
<p role="status" id="notice"></p>
<ul id="matches"></ul>
```

```js
function mountSearch(search) {
  const form = document.querySelector('#tasks');
  const input = document.querySelector('#term');
  const reset = document.querySelector('#reset');
  const retry = document.querySelector('#retry');
  const notice = document.querySelector('#notice');
  const submit = document.querySelector('#submit');
  const list = document.querySelector('#matches');
  const lifetime = new AbortController();
  const options = { signal: lifetime.signal };
  let generation = 0;
  let active;

  let inFlightQuery = null;
  async function run() {
    const query = input.value.trim();
    // In-flight lock (dedupe for the same intent): re-submitting or double-clicking the same query while it runs is ignored — it goes out once.
    // A changed query term is a new intent: it supersedes the old request (abort + generation guard) and is not blocked by the lock.
    // The generation guard only stops late write-backs, not duplicate sends, so both are needed.
    if (inFlightQuery === query) return;
    inFlightQuery = query;
    submit.setAttribute('aria-busy', 'true');
    const mine = ++generation;
    active?.abort();
    active = new AbortController();
    if (reset === document.activeElement || retry === document.activeElement) input.focus();
    retry.hidden = true;
    list.replaceChildren();
    notice.textContent = '正在查询…'; // kept verbatim: "Searching…"
    try {
      const titles = await search(query, active.signal);
      if (mine !== generation) return;
      for (const title of titles) {
        const item = document.createElement('li');
        item.textContent = title;
        list.append(item);
      }
      reset.hidden = !query;
      notice.textContent = titles.length
        ? `找到 ${titles.length} 项`
        : query
          ? '没有匹配的任务'
          : '暂无任务'; // kept verbatim: "Found N item(s)" / "No matching tasks" / "No tasks yet"
    } catch {
      if (mine !== generation) return;
      // A recoverable query failure is announced politely via role="status" and keeps a way to retry;
      // reserve role="alert" for blocking failures (e.g. a rejected submission with no way back) — match the role to the urgency
      notice.textContent = '查询失败，已保留输入，请重试'; // kept verbatim: "Search failed; your input is kept — please retry"
      retry.hidden = false;
      reset.hidden = !query; // keep the clear-filter escape hatch in the failure state; don't hide reset
    } finally {
      if (mine === generation) {
        inFlightQuery = null;
        submit.removeAttribute('aria-busy');
      }
    }
  }

  form.addEventListener(
    'submit',
    (event) => {
      event.preventDefault();
      void run();
    },
    options
  );
  retry.addEventListener('click', () => void run(), options);
  reset.addEventListener(
    'click',
    () => {
      input.value = '';
      void run();
    },
    options
  );
  void run();
  return () => {
    generation++;
    active?.abort();
    lifetime.abort();
  };
}
```

When checking, let an early request ignore cancellation and arrive late, then create a failure. After pressing retry, focus should return to a position where typing can continue, and if the user actively moved focus during loading, it must not be stolen back on completion. A demo-injected query can only prove view behavior. The real data contract is verified separately.

## Negative example

```html
<!-- Violation 1: decorative slogans that say nothing; violation 2: a div standing in for a button, not keyboard-focusable -->
<!-- Text kept verbatim: badge "AI-powered · blazing-fast workspace"; "Start an unprecedented journey of efficient collaboration and effortlessly command every spark of inspiration and data!" -->
<section class="hero-card">
  <span class="badge">AI 智能赋能 · 极速丝滑工作台</span>
  <p>在这里开启前所未有的高效协作之旅，轻松掌控每一份灵感与数据！</p>

  <!-- Violation 3: fake save — no request is sent, failures are ignored, success is reported anyway (text kept verbatim: "Saved!" / "Save changes") -->
  <div class="fake-btn" onclick="alert('保存成功！')">保存更改</div>

  <!-- Violation 4: dead button — clicking it does nothing (label kept verbatim: "Export report") -->
  <button onclick="console.log('TODO: export')">导出报表</button>
</section>
```

The above negative example is full of decorative promotional filler, lacks loading, empty, error, and retry-recovery mechanisms, uses a keyboard-inaccessible `<div>` to fake "Saved successfully", and leaves a dead button that only prints a log.

## Exceptions and non-applicability

- Pure static information-display pages (not involving asynchronous requests, filtering, or form submission) are not forced to construct meaningless loading states, empty states, and retry buttons, but must still observe semantic HTML, keyboard operability, and copy-restraint requirements.
- If the requester explicitly asks first for a non-interactive low-fidelity static layout sketch, the delivery notes and a prominent position in the interface must declare "static sketch, not yet connected to real interaction and persistence", and the static sketch must not be delivered as a completed feature.

## Verification and coverage boundaries

- **What the browser checks and what review checks**. `tests/e2e/handbook-examples.spec.ts` directly runs the query positive example, simulating late arrival, rejection, and recovery. Other operations still require review: whether interaction is genuinely complete end to end, whether save results are faithful to the real asynchronous state, whether the five states are complete, and whether copy is restrained cannot be judged by a single static syntax checker. The static slice covers only the dead-button corner: a JSX event handler that is empty or only logs to `console` is blocked by a selector, with paired fixtures in `fixtures/lint/`; the five states, fake saves, and copy still need browser walkthrough and review.
- Acceptance should combine a manual walkthrough in a real browser and Playwright E2E assertions (covering the normal flow, empty results, failure injection, click/keyboard recovery, and save-result verification).
