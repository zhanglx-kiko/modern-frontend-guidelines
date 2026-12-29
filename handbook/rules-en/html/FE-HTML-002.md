## Requirements

1. **Prefer native semantic elements for interactive controls; never use a non-semantic `<div>`/`<span>` as a pseudo-button or pseudo-link**:
   - An **action** that changes in-page state, submits, opens or closes a dialog, switches a filter, or copies must use a native `<button>` (and, in a form context, declare `type` explicitly per `FE-HTML-001`);
   - **Navigation** that jumps to a target URL, locates an anchor, or supports right-click "open in new tab" must use an `<a href="...">` with a valid `href`; do not use `<a href="#">` or an `<a>` without `href` as a button;
   - For form interactions such as selection, input, and switches, prefer native `<input>`, `<select>`, `<textarea>`, and `<fieldset>`/`<legend>` combinations.
2. **A form control that takes user input must have a programmatic name, preferably through an associated `<label>`** (`type="hidden"` cannot be labeled, so do not force a label onto it; `submit`/`button`/`reset`/`image` take no label and are named by `value`/`alt`):
   - Prefer explicit association (`<label for="field-id">` paired with a unique `id="field-id"` in the same tree) or implicit wrapping (`<label>字段名 <input ... /></label>`, where 字段名 means “Field name”); in compact layouts `aria-labelledby` pointing at existing visible text is an equivalent name, but do not use it to dodge a label you could simply write;
   - When the same component is rendered multiple times on a page (for example a multi-row list form or multiple micro-frontend/SSR instances), generate a unique `id` (such as a framework `useId` or a scope prefix) to prevent a `for`/`id` conflict from making a click on the second row's label focus the first row's input;
   - **Never use `placeholder` alone as a substitute for a label or programmatic name**; an icon-only button must provide a programmatic accessible name (such as `aria-label` or visually hidden `.sr-only` text).

3. **Controls must have a programmatically determinable name, role, and actual state**:
   - Prefer naming with a visible label. When there is a visible text label, make the accessible name contain that text and preferably start with the visible text (WCAG 2.5.3 Label in Name), so voice control can match what the user sees; do not let a button read "Download" while its `aria-label` says "Get attachment";
   - Repeated rows may add the object to the name (such as "Download invoice for order A17"), icon-only buttons must have a name explaining their purpose, and decorative icons use `aria-hidden="true"` so they are not read out redundantly;
   - Expose selected, expanded, and invalid states truthfully through native attributes (`checked`, `disabled`, `aria-expanded`, `aria-invalid`, `aria-selected`, and the like) as the actual control requires; composite-widget pattern details are covered by `FE-A11Y-004`, `FE-A11Y-005`, and `FE-A11Y-008`; not distinguishing state by color alone and contrast are covered by `FE-A11Y-006`.

**Check the rendered result first.** `for` resolves to the first element with a matching `id` in the same tree. If the first match is an ordinary `div`, a later input with the same name will not be associated either. Writing "Edit" on every row of a list makes it hard for readers to tell which object it acts on. Keep the visible action word and complete the name with the row title, for example "Edit the April report". Inputs in multiple instances each need a unique `id`; do not let the second row's `label` point at the first row.

## Rationale and typical failure consequences

Native `<button>`, `<a href>`, and `<label>` come with a complete interaction protocol in browser engines and assistive technologies out of the box, while hand-simulating with a `<div>` easily omits key behaviors:

- **Keyboard users cannot operate it at all**: a `<div onclick="...">` is by default neither in the `Tab` focus sequence nor responsive to `Enter`/`Space` activation, and does not support the `disabled` attribute to prevent activation, directly violating WCAG 2.2 SC 2.1.1;
- **Assistive-technology role and name are missing**: screen readers and voice-control software cannot recognize a bare `<div>` as a clickable button, nor announce to visually impaired users the purpose of an input with no associated `<label>`;
- **Click target degrades**: under WHATWG HTML 4.10.4, after a `<label>` is associated, the browser can focus the input or toggle the checkbox/radio following platform conventions; without the association, mobile users and users with fine-motor impairments are forced to aim precisely at a tiny checkbox;
- **`placeholder` cannot replace a label**: the `placeholder` disappears as soon as the user types the first character, so they forget the field's meaning when proofreading, and its default contrast is often insufficient.

## Positive example

```html
<form id="member-filter-form" novalidate>
  <div class="field-group">
    <label for="member-keyword">成员姓名或邮箱</label>
    <!-- A filter keyword is not a sign-in field: turn autofill off so the browser does not fill account details into it -->
    <input
      id="member-keyword"
      name="keyword"
      type="search"
      placeholder="例如：zhang@example.com"
      autocomplete="off"
    />
  </div>

  <fieldset>
    <legend>成员状态</legend>
    <label>
      <input type="checkbox" name="onlyActive" value="1" />
      仅显示在职成员
    </label>
  </fieldset>

  <div class="action-bar">
    <!-- In-page actions use a native button with an explicit type -->
    <button type="submit">应用筛选</button>
    <button type="button" data-action="reset">重置条件</button>
    <button type="button" aria-label="导出当前筛选结果">
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16">
        <path
          d="M8 2v8m0 0L5 7m3 3 3-3M3 13h10"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
        />
      </svg>
    </button>

    <!-- The visible text starts the accessible name; repeated rows add the object to tell them apart, and the decorative icon is not read out -->
    <button type="button" aria-label="下载订单 A17 的发票">
      <span aria-hidden="true">↓</span> 下载
    </button>

    <!-- Page navigation uses a native link with a real URL -->
    <a href="/docs/member-roles">查看权限说明</a>
  </div>
</form>
```

Enter a 成员姓名或邮箱 (member name or email), for example `zhang@example.com`. Under 成员状态 (member status), 仅显示在职成员 limits the list to active members. 应用筛选 applies the filters and 重置条件 resets them.

The icon button exports the filtered results. The visible 下载 (download) starts the accessible name 下载订单 A17 的发票 (download the invoice for order A17). 查看权限说明 opens the permissions guide.

## Negative example

```html
<div class="bad-filter-form">
  <!-- Violation 1: placeholder alone as the label, with no associated <label>; once text is entered, nothing labels the field -->
  <input type="text" placeholder="请输入成员姓名或邮箱" />

  <!-- Violation 2: bare div/span with click handlers impersonating buttons and navigation; not Tab-focusable and without button/link semantics -->
  <div class="btn-primary" onclick="submitFilter()">应用筛选</div>
  <span class="btn-link" onclick="location.href='/docs/member-roles'">查看权限说明</span>

  <!-- Violation 3: visible text and accessible name diverge, so voice control cannot match what is seen -->
  <button type="button" aria-label="获取附件">下载</button>

  <!-- Violation 4: the icon-only control has no accessible name, and <a href="#"> is misused as a reset action -->
  <a href="#" onclick="resetFilter(); return false;">
    <svg width="16" height="16" viewBox="0 0 16 16"></svg>
  </a>
</div>
```

The placeholder asks for a member name or email. 应用筛选 (apply filters) and 查看权限说明 (view permission details) imitate native controls. The button says 下载 (download), but its accessible name is 获取附件 (get attachment).

## Exceptions and non-applicability

- When a requirement really needs a composite interactive control that native HTML does not yet cover (such as a multi-column TreeGrid or a custom Combobox supporting asynchronous search), a non-native container may be used, provided the WAI-ARIA APG keyboard and role specifications are strictly followed and real browser keyboard tests are added.
- Inside an extremely compact toolbar or table cell, if the interface context already clearly indicates the input's purpose through a table header or an adjacent heading, a `.sr-only` visually hidden `<label>` or `aria-labelledby` associating existing visible text is allowed, but a missing programmatic accessible name is still prohibited.

## Verification and coverage boundaries

Copy two rows and swap their order. Clicking the second row's label should focus only that row's input, and keyboard-activating that row's action should change only the corresponding record. Check whether the accessible name conveys both the action and the object.

- **Real browser test (`browser`)**: `tests/e2e/rule-explorer.real.spec.ts` uses `page.getByLabel('检索规则（中文、英文或规则编号）')` (“Search rules by Chinese text, English text, or rule ID”) in Chromium to verify the search box's `<label>` association, and verifies through the natural `Tab` key order and `Space`/`Enter` activation that the native `<button>` elements in the `Rule Explorer` sample are focusable and operable.
- **Static-check slice (`static`, `partial`)**: placeholder `href="#"` / `href=""` and an `a` without `href` carrying `onClick` as a button are blocked by selectors, with paired fixtures in `fixtures/lint/`. Angular templates also enable `@angular-eslint/template/click-events-have-key-events` to flag click handlers without keyboard events.
- **Manual-review boundary (`manual`)**: the keyboard path for a `div` pseudo-button that has a `role` cannot be checked. A `div`/`span` with `onClick` and no `role` is blocked by a selector, and Angular template clicks without keyboard events are flagged by `click-events-have-key-events`. Label association cannot be checked. The sample E2E covers only the `Rule Explorer` page. Multi-instance `id` uniqueness, icon-only button naming, composite ARIA controls, and the real screen-reader experience (NVDA / VoiceOver / JAWS, not actually tested in this repository) in a business project must be covered by code review and dedicated accessibility testing.
