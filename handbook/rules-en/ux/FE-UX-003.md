## Requirements

First mark out the object the user is handling, its current state, and what can be done next. Place amounts, scope, limits, and consequences that affect the decision near the corresponding action. Distinguish the three action scopes — page, group, and single row — avoiding multiple "OK" buttons whose targets cannot be identified appearing simultaneously.

- Use a business verb for the primary action, for example "Submit for review". Save draft, cancel, and delete should each state their consequences, and dangerous actions must not be hard to distinguish from the most common action.
- Keep field labels, units, required markers, and failure-recovery prompts. Delete sentences that merely restate the button, badges with no state meaning, and decorative groupings that break up continuous content. Metrics, cards, and badges may be kept when they have comparison, grouping, or state-identification value.
- In review, distinguish task defects, accessibility problems, design-system conventions, and personal preference. Point out "the two Save buttons cannot be distinguished as to which orders they will submit" and the reproduction path; a preference for corner radius or a certain color scheme cannot alone be judged a defect.

## Rationale and typical failure consequences

Both the top of the edit page and the bottom of the modal say "Save". The user thinks they are only changing a note, but submits the whole order for review. Adding a paragraph of explanation is also unlikely to let someone operating in a hurry reliably distinguish the two entries.

## Positive example

```html
<form action="/orders/A17" method="post" aria-labelledby="review">
  <h2 id="review">订单 A17 · 待提交</h2>
  <p>提交后进入财务复核，复核期间不能修改明细。</p>
  <label>复核备注 <input type="text" name="note" /></label>
  <!-- Main submit first: implicit submission via Enter in a field triggers the first submit button,
       so the default action is submit-for-review, not save-draft; if the product wants draft-saving by default, swap the order and say so explicitly -->
  <button type="submit" name="intent" value="review">提交复核</button>
  <button type="submit" name="intent" value="draft" formnovalidate>保存草稿</button>
</form>
```

Order A17 awaits submission. The notice explains that finance will review it and users cannot change line items during review. 复核备注 labels the review note. 提交复核 submits the order for review and 保存草稿 saves a draft.

The buttons belong to the same form. The server distinguishes draft from submission for review by intent, separately validating fields allowed to be missing and operation permissions. The default submission behavior is already determined by button order (Enter triggers submit for review); changing the order changes the default action and must be reviewed in sync. Adding `aria-labelledby` to a `form` makes it a landmark; on multi-form pages the number of landmarks must be evaluated to avoid landmark proliferation.

## Negative example

```html
<h2>智能操作中心</h2>
<p>请点击下方按钮完成您希望进行的操作。</p>
<button type="button">确定</button>
<button type="button">确定</button>
```

The heading reads “Smart operations center.” The instruction says “Click a button below to do what you want.” Both buttons say 确定 (OK).

## Exceptions and non-applicability

Parallel tasks may each have one clear action entry. High-density operator consoles for experienced users may keep a compact layout, but key actions must not be distinguishable only by hover explanations.

## Verification and coverage boundaries

Give a first-time user two tasks: "only save the draft, do not submit for review" and "submit A17 to Finance". Record whether they can state the object and consequences before executing, then check the real state. This evaluation depends on the business flow and cannot be adjudicated by card count or screenshot style.
