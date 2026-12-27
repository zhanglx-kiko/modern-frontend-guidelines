## Requirements

Visual regression usually dies the same death: baselines pile up, failures get frequent, and the team develops muscle memory — red run, `--update-snapshots`, green run, merge. Baselines like that catch nothing and still eat review time. This rule isn't about how to take screenshots; it's about governing baselines so they're worth keeping. Positioning first: screenshot comparison is a visual check that covers "the layout changed and nobody noticed". It doesn't replace behavior assertions for clicks, forms, and keyboard (FE-TEST-002). A page that screenshots fine is not necessarily a page that works.

1. **Baseline the surfaces worth baselining, not the whole site.** Start with surfaces that are stable and expensive to break: design-system components in their states, key form pages, marketing landing pages, layouts across breakpoints and themes. Every baseline should answer "if this goes red, what broke?" A full-page screenshot that can't answer that is just noise. Before capturing, assert behaviorally that the page reached the expected state — heading visible, data loaded — or you'll baseline a loading skeleton and be wrong from birth.
2. **The environment that generates baselines is the environment that compares them.** Font rendering and anti-aliasing differ across operating systems; Playwright puts a platform suffix in baseline filenames for exactly this reason. Generate baselines where they'll be compared, which is usually the CI container image. Don't commit images generated on a local macOS machine over CI's Linux baselines; to update locally, run the same container CI runs. Browser or Playwright upgrades can drift every baseline at once — batch those updates separately with the reason stated, don't sweep them into a feature change.
3. **Make the page deterministic before reaching for thresholds.** Handle dynamic content in order: pin data with fixtures or route interception, fix the clock (FE-TEST-005), pin locale, timezone, and viewport in test config, disable animations explicitly (`animations: 'disabled'` written out, not left to tool defaults), and wait for fonts before capturing. What genuinely can't be pinned — third-party avatars, ad slots; relative timestamps get a fixed clock first and a mask only if that fails — gets the smallest possible `mask`, with the masked content covered by behavior assertions instead; don't mask so wide that your own UI disappears under it. Thresholds come last: `threshold` is per-pixel color tolerance, `maxDiffPixels`/`maxDiffPixelRatio` is how many pixels may differ, and they aren't interchangeable. Loosening either needs a per-case reason. Setting the ratio to a few percent to "fix flakiness" is announcing that small misalignments and overlapping text no longer need reporting.
4. **Updating a baseline is a code change; review every image.** When the UI changes on purpose, run `--update-snapshots` scoped to the affected tests (by file or test name), and review the resulting images in the PR — actually look at the diffs, don't approve filenames. **Never auto-update baselines in CI to turn a failure green**; that's letting the thing under test approve itself. First-time baselines for new tests go through review too: if the first capture caught the wrong state, every later comparison aligns against a mistake. Baseline files live in version control, reviewed with the tests they belong to.
5. **Fix flakiness at the root; quarantine with an expiry date.** Occasional failures usually trace back to unpinned data, animations left on, late fonts, or environment mismatch. If the cause stays elusive, quarantine temporarily with an owner and a deadline; past the deadline, delete the test or demote it to manual checking rather than letting "known flaky" teach everyone to ignore red. Retrying visual tests until they pass is the same trap — it can mask a real regression, and the diff image should survive for a human to judge.

## Rationale and typical failure consequences

The classic decay: baselines generated on individual laptops, CI red every day over font differences, thresholds loosened again and again until a change that pushes a button off-screen sails through. Or CI gains an auto-update step, the pipeline is forever green, and visual regression becomes a screenshot-generating ritual. Or baselines nobody reviews: one update captures a blank page, and from then on a genuinely blank page "matches the baseline".

## Positive example

```ts
import { test, expect } from '@playwright/test';

// Viewport, locale, and timezone are pinned in the desktop project in playwright.config; not repeated here.
test('订单确认页在桌面视口下的长相', async ({ page }) => {
  // Pin time and data first; only then does the page have a definite look.
  await page.clock.setFixedTime(new Date('2026-12-27T10:00:00+08:00'));
  await page.route('**/api/orders/42', (route) =>
    route.fulfill({ json: { id: 42, total: '128.00', status: '待支付' } })
  );
  await page.goto('/orders/42/confirm');

  // Confirm the expected state before capturing: a visible heading is not
  // enough — assert the data has loaded too, or a skeleton screen with a
  // heading becomes the baseline. A blank page must never get that chance either.
  await expect(page.getByRole('heading', { name: '确认订单' })).toBeVisible();
  await expect(page.getByText('128.00')).toBeVisible();
  await expect(page.getByText('待支付')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);

  await expect(page).toHaveScreenshot('order-confirm-desktop.png', {
    animations: 'disabled',
    // The third-party avatar can't be pinned, so mask just that small region;
    // it has no semantic anchor, hence the testId locator, noted here.
    mask: [page.getByTestId('user-avatar')],
    // Reason: anti-aliasing around the amount still jitters by a few pixels in
    // the CI container; 0.1% tolerates only that noise — a small misalignment
    // or overlapping text differs by far more and still gets reported.
    maxDiffPixelRatio: 0.001
  });
});
```

The test checks the desktop appearance of the order confirmation page. It locates 确认订单 (confirm order) and waits for the fixture’s 待支付 (awaiting payment) status.

Update baselines scoped, and look at every image:

```bash
# Only the affected tests; the updated images go through PR review.
# This command never runs in CI.
npx playwright test tests/visual/order-confirm.spec.ts --update-snapshots
```

## Negative example

```yaml
# Auto-updating baselines in CI: the failure becomes the new baseline
# on the spot, and the pipeline is green forever.
- run: npx playwright test --update-snapshots
- run: npx playwright test
```

```ts
// Live data, live clock, animations on, then a fat threshold to crush
// the flakiness: small misalignments and overlapping text will never
// be reported again.
await page.goto('/dashboard');
await expect(page).toHaveScreenshot({ maxDiffPixelRatio: 0.05, threshold: 0.9 });
```

## Exceptions and non-applicability

Canvas drawing, maps, video frames, WebGL — regions whose pixels are inherently unstable can be masked or left without baselines, proven instead by state and behavior assertions. Third-party embeds (ads, chat widgets) that can't be pinned get masked, narrowly. Pages still being redesigned every week don't need baselines yet; a look that changes daily only produces daily updates. Add them once the page settles, and note when.

## Verification and coverage boundaries

Deliberately change one global style (button padding, say): the matching baseline test should fail with a diff that points at the change, and reverting should restore green. Read the most recent baseline-update PR: scope limited to affected tests, every diff actually looked at, threshold loosening justified in writing. Run the same test on a different OS than CI and confirm nobody overwrites CI baselines with locally generated ones.

This repository has no visual regression baselines, so environment parity, review habits, and threshold discipline need verification against real CI runs in the target project. Playwright is the example here; equivalent mechanisms in other screenshot tools follow the same governance.
