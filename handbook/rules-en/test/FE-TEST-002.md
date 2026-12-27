## Requirements

1. **Assert around user-visible behavior and real contracts**:
   - Component tests and end-to-end tests must preferentially write assertions based on user-perceivable semantic roles, labels, visible text, ARIA states, focus position, and real interface response contracts (such as Playwright `getByRole`, `getByLabel`, `toBeFocused`, `waitForResponse`);
   - It is forbidden to claim interaction logic is correct solely by checking a component's private variables, fragile style class names, or taking a single static screenshot.
2. **Guarantee strict test-case isolation and repeatability**:
   - Each test case must prepare its own initial state and clean up its own side effects at the end (temporary directories, route interception, event listeners, browser storage, and simulated clocks); relying on a fixed execution order between test cases or on shared mutable global state is strictly forbidden.
3. **Strictly observe the mock boundaries of unit, component, and real-browser E2E tests**:
   - **Unit tests**: focus on pure business logic, contract parsers, state controllers, and boundary error handling; minimal interface doubles conforming to the real contract may be used;
   - **Real-browser E2E main flow**: must run against the real build artifact and a real browser environment; the core normal read/browse flow follows real same-origin HTTP or a real test backend, and **the main flow must not be replaced by full network mocking**;
   - **Controllable network interception is only for fault and timing injection**: when using Playwright `page.route()` to inject `500` errors, network disconnection, slow responses, or out-of-order responses, this must be clearly isolated into dedicated fault/timing cases with the double boundary explicitly marked; **claiming that pure mock tests or pure screenshot tests have proven real frontend-backend integration is strictly forbidden**.
4. **Strictly forbid swallowing the test's own exceptions in network route interception handlers**:
   - When handling client aborts in asynchronous route callbacks such as `page.route()`, **using an empty `catch {}` to treat every error as "the client has cancelled" is strictly forbidden**;
   - Only when real client-abort evidence (such as `net::ERR_ABORTED`) is observed by combining the browser `requestfailed` event with `request.failure()` may it be classified as a client-initiated cancellation; the evidence event is not guaranteed to arrive before `route.fulfill()` throws, so wait asynchronously (with a timeout) for the same request's evidence before judging, rather than checking synchronously once in the catch block; any file-read failure (such as `ENOENT`), test payload-construction exception, or `route.fulfill()` error without cancellation evidence must propagate up as-is and cause the test to fail.

**Split one acceptance check by strength of evidence.** Intercepting a request and returning an error can prove the form retains its input and retry works. Removing the interception, issuing a real request, reopening the object, and checking the returned version is what proves this change was accepted by the server and can be read again. Verifying persistence additionally requires checking the agreed authoritative record.

## Rationale and typical failure consequences

- **Implementation-detail-oriented or pure-screenshot tests**: testing only internal state fields causes large-scale fragile false alarms during refactoring, yet fails to discover a button not bound to an event, DOM hidden occlusion, or keyboard focus being impossible; static screenshots are completely blind to clicks, asynchronous out-of-order completion, and retry recovery;
- **Out-of-boundary mocking masking real defects**: after mocking every interface in E2E into hand-written fake objects, even if a real backend field is renamed, a static asset path returns `404`, or CORS/MIME type configuration is wrong, the tests still show all green;
- **Route callbacks silently swallowing errors creating false passes**: the typical incident this repository's `tests/unit/route-control.test.ts` specifically regression-guards against is this — if a test helper does `try { ... } catch { return; }` inside `page.route()`, when a fixture JSON file path is mistyped and throws `ENOENT`, or the payload-construction code itself throws, the error is swallowed and misjudged as "the request was cancelled by the client", rendering the whole set of asynchronous fault tests completely ineffective.

## Positive example

```ts
// 1. Real-browser main-flow acceptance (no network mocks; assertions on real HTTP and user-visible behavior)
import { expect, test } from '@playwright/test';

test('loads real rule detail via same-origin HTTP and updates visible heading', async ({
  page
}) => {
  const indexResp = page.waitForResponse(
    (res) => res.url().endsWith('/index.json') && res.status() === 200
  );
  await page.goto('/');
  await indexResp;

  const detailResp = page.waitForResponse(
    (res) => res.url().endsWith('/rules/FE-HTML-001.json') && res.status() === 200
  );
  // Compliant: locate by role and visible text, not CSS class names/ids (data-* only as a last resort when no semantic anchor exists, with a note);
  // locators must be unique on the page — narrow status/heading by visible text or container when several match, to avoid strict-mode conflicts
  await page.getByRole('button', { name: /FE-HTML-001/ }).click();
  await detailResp;

  await expect(page.getByRole('status')).toContainText('已加载 FE-HTML-001');
  await expect(page.getByRole('heading', { name: /FE-HTML-001/ })).toBeVisible();
});
```

The test expects the status “Loaded FE-HTML-001.”

```ts
// 2. Route interception without swallowing errors: treat a failure as a client abort only on observed ERR_ABORTED evidence from the real client; every other error must be thrown
interface StrictRoute {
  request(): { failure(): { errorText: string } | null };
  fulfill(data: { status: number; body: string }): Promise<void>;
}

export async function fulfillStrictRoute(
  route: StrictRoute,
  buildPayload: () => { status: number; body: string },
  // This must be bound to the individual request: the caller registers requestfailed observations per request object and provides a function
  // that waits for the evidence (e.g. this repository tracker's waitForAbortEvidence(request, 1500)); a global boolean flag must not leak across requests
  waitForAbortEvidence: () => Promise<boolean>
): Promise<'fulfilled' | 'aborted-by-client'> {
  // Payload-construction and fixture-read failures propagate as-is; never swallow them
  const payload = buildPayload();
  try {
    await route.fulfill(payload);
    return 'fulfilled';
  } catch (error) {
    // Compliant: first wait asynchronously for the same request's requestfailed evidence (with a timeout, e.g. 1500ms), then judge;
    // a single synchronous check races: if the evidence has not arrived yet, it misclassifies a real client abort as a test error and rethrows it
    const observedAbort = await waitForAbortEvidence();
    const errText = route.request().failure()?.errorText ?? '';
    // Classify as a client abort only when both pieces of evidence for the same request hold; if only one holds, rethrow
    if (observedAbort && errText.includes('ERR_ABORTED')) {
      return 'aborted-by-client';
    }
    throw error;
  }
}
```

## Negative example

```ts
// Violation 1: fully mocking the API, sleeping for fixed durations, and taking only static screenshots, yet claiming end-to-end integration is verified
test('fake integration check', async ({ page }) => {
  await page.route('**/api/**', async (route) => {
    try {
      const body = buildBrokenFixture(); // Violation 2: an error thrown here is silently swallowed by the catch below!
      await route.fulfill({ status: 200, body });
    } catch {
      // Mistaking every test-code exception for a client cancellation keeps the test falsely green forever
    }
  });

  await page.goto('/');
  await page.waitForTimeout(1000);
  await page.screenshot({ path: 'proof.png' });
});
```

The negative example above breaks several hard rules at once: using full mocking and a single static screenshot in place of real HTTP and user-behavior assertions, relying on a fixed-time wait, and silently swallowing the test code's own exception with an empty `catch` in the route interception callback.

## Exceptions and non-applicability

- When the automated test environment cannot, for security or billing reasons, directly connect to a real third-party external service (such as a bank payment gateway or SMS provider), a contract double conforming to the real interface schema may be connected at the boundary layer, but it must be explicitly declared that this scope does not constitute real external integration verification.
- Graded real-backend requirement: at least one core read/write main flow follows real same-origin HTTP or a real test backend; other flows may use controlled contract doubles, but the double boundary must be stated explicitly in the cases and the report, and double results must not be described as real integration conclusions.
- The prohibitions on route callbacks swallowing the test's own exceptions and on using pure screenshots in place of behavior assertions **have no exceptions**.

## Verification and coverage boundaries

Use a response that returns success while a read-back still shows the old value as a counterexample. Asserting with the same object and version, the fault case should fail and the normal control should pass. The report separately records the real browser, double data, actual services, and unverified boundaries.

- **Unit tests (`unit`)**: `tests/unit/route-control.test.ts` performs negative and positive verification on `tests/e2e/route-control.ts`, proving that missing files (`ENOENT`), payload-construction throws, and `route.fulfill` errors without client-cancellation evidence all propagate as-is, and classification as client cancellation happens only when real `requestfailed` + `net::ERR_ABORTED` is observed.
- **Real browser tests (`browser`)**: `tests/e2e/rule-explorer.real.spec.ts` verifies, in real Chromium without relying on network mocks, full same-origin HTTP loading, search filtering, keyboard navigation, focus recovery, and no overflow at `320px` narrow screen.
- **Static-check slice (`static`, `partial`)**: `.only` on `it`/`test`/`describe` (including `test.describe.only`) is blocked by a selector, so committing it is caught, with paired fixtures in `fixtures/lint/`.
- **Manual review boundary (`manual`)**: mock boundaries and assertion quality cannot be checked; whether new business cases have hidden state pollution, excessive mocking, or a delivery report exaggerating the integration scope still needs to be checked in code review against the test source and delivery evidence.
