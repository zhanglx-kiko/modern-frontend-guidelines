## Requirements

First write an outline that still reads clearly away from the layout. A business page uses `main` to mark the body, the main heading states the object being handled, sibling regions use sibling-level headings, and expanding a subtopic goes one level deeper at a time. Adjust font size with CSS; avoid choosing a heading level by appearance.

When reusing a "payment records" section, the page supplies the appropriate heading element or level. If on a narrow screen the summary is moved before the table, the DOM order and keyboard path should be checked along with it.

## Rationale and typical failure consequences

If every card carries its own top-level heading, readers can hardly tell from the heading list how orders, payments, and refunds are nested. Merely bolding a passage of text makes heading navigation skip the whole passage.

## Positive example

```html
<main>
  <h1>订单 A17</h1>
  <section>
    <h2>付款记录</h2>
    <h3>首次付款</h3>
    <p>已到账 200 元</p>
  </section>
  <section>
    <h2>配送地址</h2>
    <p>待确认</p>
  </section>
</main>
```

Under 订单 A17 (order A17), 付款记录 (payment history) lists 首次付款 (first payment) and 已到账 200 元 (200 yuan received). 配送地址 (delivery address) says 待确认 (awaiting confirmation).

## Negative example

```html
<main>
  <div class="title">订单 A17</div>
  <h4>付款记录</h4>
  <h1>首次付款</h1>
  <h5>配送地址</h5>
</main>
```

The headings jump from 付款记录 (payment history) to 首次付款 (first payment) and 配送地址 (delivery address). 订单 A17 (order A17) lacks a heading.

## Exceptions and non-applicability

A purely layout container does not need a heading artificially added. When ending a deep subsection you may return directly to the previous or a higher level, for example from a third-level subsection back to the next second-level topic.

## Verification and coverage boundaries

Read only the headings and levels and confirm that "first payment" belongs to "payment records". Collapse the payment section and expand it again, and check that "delivery address" is still at the same level as the payment section.

This repository has no checker that automatically judges how content nests; check it against the copy and the accessibility tree.
