## Requirements

1. When verifying behavior sensitive to completion order — asynchronous races, stale-result protection, interleaved loading states, error retries, and the like — it is recommended to use deterministic synchronization means such as a **controllable Promise (Deferred)** to explicitly orchestrate when each request is issued, suspended, completed, or failed, and to **avoid guessing execution order with an unstable fixed `setTimeout`**.
2. Constructing a controllable asynchronous test should follow three basic practices:
   - **Truly connect the controllable loader to the production controller**: inject the `deferred.promise` created on each call as the loader's return value into the real production state controller (such as `RuleExplorerController`) and call real production methods (such as `controller.selectRule(...)`); do not rewrite a demo version of the controller in the test;
   - **Explicitly observe order and intermediate state**: assert the order in which requests A and B were issued; release B, wait for B to settle, and assert the intermediate state; then release the late A, wait for A to fully settle, and assert the completion order and that the terminal state still belongs to B;
   - **Weigh the implementation by layer**: at the pure state/data layer, prefer controllable Promises to verify late responses that cannot be cancelled or were cancelled too late; for timer/debounce logic, prefer fake timers; for real browser interaction and real HTTP paths, verify with Playwright `page.route()` together with `waitForResponse` / `requestfailed`.
3. This rule is a **[reference]**-level practice guide: a controllable Promise is one concrete implementation verified in this repository as clear and zero-jitter, and it **must not be mandated as the only asynchronous testing means for all projects**; the mandatory force of deterministic timing proof comes from the acceptance criteria of `FE-ASYNC-001`, while this rule only provides an implementation method and imposes no mandate on its own.

## Rationale and typical failure consequences

If a race test relies on "make request A `setTimeout(100)`, request B `setTimeout(20)`, then `sleep(200)` in the test", under high CI load, cold starts, or different operating-system scheduling it easily leads to:

- occasional timing inversion causing the test to flake for no reason (flaky);
- in the actual test, A already returning before B is issued, so no out-of-order scenario is constructed at all, yet the test "passes green" and creates a false sense of safety;
- the test ending early after only asserting "the old request had `abort()` called on it", without verifying whether late data is really blocked by the state layer when cancellation is too late or the underlying operation cannot be cancelled.

## Positive example

The following is excerpted from this repository's actually passing `tests/unit/deferred.ts` and `tests/unit/async-controller.test.ts` (calling the `selectRule` method of the production controller `examples/rule-explorer/src/controller.ts`): of the 7 timing verifications, only 1 out-of-order case is shown here; see the test files in the repository for the rest. Fixtures are read as real JSON from `generated/explorer/` by `loadRealIndex` / `loadRealDetail`; their source is indicated here in call form, and the fragment cannot run independently of the in-repository fixtures.

```ts
import { RuleExplorerController } from '../../examples/rule-explorer/src/controller.js';
import type {
  RuleDataLoader,
  RuleDetailDocument,
  RuleIndexDocument
} from '../../examples/rule-explorer/src/types.js';
import { createDeferred, type Deferred } from './deferred.js';

interface RecordedRequest {
  readonly ruleId: string;
  readonly deferred: Deferred<RuleDetailDocument>;
  readonly signal?: AbortSignal;
}

// 1. Build a controllable loader: each loadRuleDetail returns its deferred.promise (deliberately not rejecting immediately on abort, simulating late cancellation)
function createControllableLoader(indexDoc: RuleIndexDocument) {
  const requests: RecordedRequest[] = [];
  const loader: RuleDataLoader = {
    async loadIndex(): Promise<RuleIndexDocument> {
      return indexDoc;
    },
    loadRuleDetail(ruleId: string, signal?: AbortSignal): Promise<RuleDetailDocument> {
      const deferred = createDeferred<RuleDetailDocument>();
      requests.push({ ruleId, deferred, signal });
      return deferred.promise;
    }
  };
  return { loader, requests };
}

// 2. Choreograph deterministically in the test: A sent first -> B sent later -> B succeeds first -> A succeeds late -> assert send order, completion order, and terminal state
const indexDoc = loadRealIndex();
const detailA = loadRealDetail('FE-HTML-001');
const detailB = loadRealDetail('FE-CSS-001');
const { loader, requests } = createControllableLoader(indexDoc);
const controller = new RuleExplorerController(loader);
await controller.initialize();

const events: string[] = [];
const runA = controller.selectRule('FE-HTML-001').finally(() => events.push('A-settled'));
const runB = controller.selectRule('FE-CSS-001').finally(() => events.push('B-settled'));

// Confirm the send order and that the AbortController optimization has fired
expect(requests.map((r) => r.ruleId)).toEqual(['FE-HTML-001', 'FE-CSS-001']);
expect(requests[0]?.signal?.aborted).toBe(true);

// Release B first and wait for B to settle
requests[1]?.deferred.resolve(detailB);
await runB;
expect(controller.getState().detail?.id).toBe('FE-CSS-001');

// Then release the late A, wait for A to fully settle, and assert B is not overwritten
requests[0]?.deferred.resolve(detailA);
await runA;
expect(events).toEqual(['B-settled', 'A-settled']);
expect(controller.getState().selectedRuleId).toBe('FE-CSS-001');
expect(controller.getState().detail?.id).toBe('FE-CSS-001');
expect(controller.getState().detailError).toBeNull();
expect(controller.getState().detailLoading).toBe(false);
```

## Negative example

```ts
// Counterexample: relying on fixed-time waits to guess at reordering, without proving A settles after B, let alone waiting for A to actually finish
test('fragile race test', async () => {
  void controller.selectRule('FE-HTML-001'); // Internally assumed to return in 80ms
  void controller.selectRule('FE-CSS-001'); // Internally assumed to return in 20ms
  await new Promise((r) => setTimeout(r, 50)); // A may not have returned yet at this point!
  expect(controller.getState().detail?.id).toBe('FE-CSS-001');
});
```

## Exceptions and non-applicability

- When timers, polling, exponential backoff, or debounce/throttle logic are involved, fake timers fit the behavior under test better than a hand-written Deferred.
- When real browser rendering, the real Fetch pipeline, HTTP status codes, and `AbortController` cooperation are involved, end-to-end verification should be completed in a real browser with a Playwright `page.route()` interceptor.
- If a team already has a deterministic timing solution based on message barriers, controllable queues, or MSW that can equally prove event order and terminal state, there is no need to forcibly replace it with `createDeferred`.

## Verification and coverage boundaries

- **Unit tests (`unit`)**: `tests/unit/deferred.ts` provides a zero-dependency strict TypeScript implementation, and `tests/unit/async-controller.test.ts` uses that helper to complete all 7 deterministic timing verifications against the production `RuleExplorerController`.
- **Manual review boundary (`manual`)**: reviewers must check whether the test truly waits for the old request to fully settle, whether it directly drives the production implementation, and whether it honestly distinguishes unit-test data-layer proof from browser end-to-end proof.
