## Requirements

Once a record is checked, it stays selected no matter how ascending/descending sort or a refresh moves its row. Store the set by stable business identifiers that are unique within the scope. Give each checkbox a name that identifies its object, and have the header show the sorted column and direction. For ordinary data tables, prefer keeping native header associations, and provide a keyboard-accessible button for the sort action.

- Distinguish "20 items selected on this page" from "all 327 matching results selected". The former acts only on currently selectable items, and partial selection must correctly express the mixed state. The latter needs a verifiable server-side query scope, exclusions, and total-count semantics.
- When paging, re-filtering, or visible permissions change, either clear the selection as agreed or explicitly show how many selections are still retained and provide a way to cancel them. Items that have lost authorization must not keep being submitted as valid targets.
- Check the objects and count before executing. Freeze the scope at submission. If the matching set is only computed at execution time, make clear it will include records that match later. Handle partial success per `FE-API-006`.

## Rationale and typical failure consequences

The user selects order B in the first row, then sorts by ID. If the system only remembers "the first row", the confirmation dialog still shows "one item", but the order actually closed in bulk becomes order A.

## Positive example

Below is a single-page, single-instance selection list. Order numbers are unique, and the preview lists identifiers in current visible order. When the two row DOM nodes move, the checkboxes move with their records.

```html
<table id="orders">
  <caption>
    待复核订单
  </caption>
  <thead>
    <tr>
      <th scope="col"><input type="checkbox" id="select-page" aria-label="选择本页全部订单" /></th>
      <th scope="col" aria-sort="descending"><button type="button">订单号</button></th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><input type="checkbox" value="B" aria-label="选择订单 B" /></td>
      <th scope="row">B</th>
    </tr>
    <tr>
      <td><input type="checkbox" value="A" aria-label="选择订单 A" /></td>
      <th scope="row">A</th>
    </tr>
  </tbody>
</table>
<p role="status" id="selection">本页未选择</p>
```

The table lists orders awaiting review by 订单号 (order ID). Checkboxes select all orders on this page, order B, or order A. 本页未选择 means “Nothing selected on this page.”

```js
function mountSelection(table, output) {
  const selected = new Set();
  const body = table.tBodies[0];
  const header = table.querySelector('[aria-sort]');
  const boxes = () => [...body.querySelectorAll('input')];
  const selectPage = table.querySelector('#select-page');
  selectPage.onchange = () => {
    for (const box of boxes()) {
      if (selectPage.checked) selected.add(box.value);
      else selected.delete(box.value);
    }
    sync();
  };
  function sync() {
    const ids = [];
    for (const box of boxes()) {
      box.checked = selected.has(box.value);
      if (box.checked) ids.push(box.value);
    }
    // Select-all checkbox mixed state: indeterminate when partially selected, without claiming everything is selected
    selectPage.checked = ids.length > 0 && ids.length === boxes().length;
    selectPage.indeterminate = ids.length > 0 && ids.length < boxes().length;
    const text = ids.length ? '本页已选 ' + ids.join('、') : '本页未选择';
    // Do not rewrite role="status" when the status text is unchanged, avoiding repeated announcements (see FE-A11Y-002)
    if (output.textContent !== text) output.textContent = text;
  }
  body.onchange = ({ target }) => {
    if (target.checked) selected.add(target.value);
    else selected.delete(target.value);
    sync();
  };
  header.querySelector('button').onclick = () => {
    const asc = header.getAttribute('aria-sort') === 'descending';
    const rows = [...body.rows];
    // ID sorting needs a business comparator: localeCompare by default puts A2 after A17;
    // identifiers containing digits need at least numeric sorting; the actual ordering rule is a business decision
    rows.sort((a, b) =>
      a.cells[1].textContent.localeCompare(b.cells[1].textContent, undefined, {
        numeric: true
      })
    );
    // Record the focused row before programmatic reordering and restore it after moving nodes, avoiding focus loss
    const focusedValue =
      document.activeElement instanceof HTMLInputElement ? document.activeElement.value : null;
    body.append(...(asc ? rows : rows.reverse()));
    if (focusedValue !== null) {
      body.querySelector(`input[value="${CSS.escape(focusedValue)}"]`)?.focus();
    }
    header.setAttribute('aria-sort', asc ? 'ascending' : 'descending');
    sync();
  };
}
```

The status reports “Selected on this page” followed by the IDs, or “Nothing selected on this page.”

## Negative example

Reusing the same table. The implementation below carries checked positions into the new sort result, so both the visual check and the object to be processed switch to a different order.

```js
function mountSelection(table, output) {
  const body = table.tBodies[0];
  const boxes = () => [...body.querySelectorAll('input')];
  let positions = [];
  body.onchange = () => {
    positions = boxes().map((box) => box.checked);
  };
  table.querySelector('button').onclick = () => {
    body.append(...[...body.rows].reverse());
    boxes().forEach((box, i) => (box.checked = positions[i]));
    const ids = boxes()
      .filter((box) => box.checked)
      .map((box) => box.value);
    output.textContent = '本页已选 ' + ids.join('、');
  };
}
```

本页已选 introduces the selected IDs on this page.

## Exceptions and non-applicability

Detail tables without bulk actions do not need checkboxes. A remote collection supporting select-all may use a server-side selection token plus exclusions; when the scope changes or the token expires, require re-confirmation.

## Verification and coverage boundaries

`tests/e2e/business-examples.spec.ts` checks B with the keyboard in Chromium and sorts, verifying row order, header state, the actual selected values, and the visible list. The negative example wrongly selects A after the same operation. The product must also page, change filters, and revoke permissions, then check the final request against the records affected on the server.
