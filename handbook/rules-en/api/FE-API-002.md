## Requirements

1. **Non-idempotent writes must have synchronous re-entry protection**:
   - For non-idempotent writes such as creating orders, charging payments, submitting approvals, issuing coupons, and posting comments, synchronously check and set a logic-layer in-flight lock (such as `inFlight`) **before the first `await`** in the asynchronous submit handler, ensuring rapid double-clicks, repeated `Enter`/`Space` presses, or programmatic re-entry cannot send multiple concurrent requests before the view repaints;
   - The interface layer synchronously reflects the submitting busy state (disabling the trigger button or setting `aria-busy="true"`), and `try ... finally` ensures reliable unlocking after success, rejection, uncertain outcome, timeout, or cancellation;
   - **Never infer that the server is idempotent merely because the frontend sent an `Idempotency-Key` header**: only when the API contract explicitly declares the server has implemented idempotency storage validation (same key + same payload reuses, same key + different payload rejects) may that key be reused for controlled retry of the same submission intent; changing the business payload or starting a new submission intent must generate a new key.
2. **Clearly distinguish response-header timeout, response-body read timeout, and the whole-request deadline**:
   - Because the WHATWG Fetch standard provides no default application-layer timeout, ordinary JSON read/write APIs must set an explicit timeout ceiling via `AbortController` + timer (or an `AbortSignal.timeout` combination within the compatibility baseline);
   - **Do not release the timeout timer early as soon as `fetch()` returns response headers, leaving `response.text()` / `response.json()` hanging indefinitely**: for ordinary short JSON APIs, use a **total deadline covering the whole request and body read** (or set header timeout and body-read timeout separately), and clean up the timer and external `AbortSignal` listener in `finally` in all cases, after the body read completes;
   - **Preserve the caller's `AbortSignal` semantics**: when the external `signal` aborts, preserve `signal.reason` as-is and classify it explicitly as caller cancellation, not confused with timeout, transport interruption, or business rejection.
3. **Strictly distinguish "contract-confirmed success", "deterministic business rejection", and "submission outcome unconfirmed"**:
   - **Deciding success must follow the specific API contract**: do not mechanically treat every `2xx` (for example, the contract requires `201 Created` + an order receipt but `204 No Content` or malformed JSON is returned) directly as business-confirmed success;
   - A **deterministic rejection** must have a contract guarantee that no side effect occurred, with status code and receipt consistent. A set of `4xx` alone cannot prove non-execution. The example accepts only `422` with a complete out-of-stock receipt as an explicit rejection.
   - **Unconfirmed outcome** includes contradictory receipts (such as `201` with `accepted: false`), unagreed status or structure, `5xx`, disconnection, and timeout. Guide the user to verify the order record first; blind retry is strictly prohibited.
   - **Cancelling the wait does not undo the business write**. If the signal was already aborted before the call, no request is sent. `JSON.stringify` may call a payload object's `toJSON()` method, which can synchronously trigger cancellation, so check `signal.aborted` again after serialization and before invoking the transport. If waiting stops after the transport layer was called, the server may already have written; preserve the original `reason` and indicate the outcome is unconfirmed. If serialization returns `undefined`, report a request construction error, release the submit lock and do not send a request.

**Unlocking the button is not the same as being able to resend.** After an order timeout, returning to an operable interface is allowed, but when the outcome is unclear, first provide a way to look it up by transaction reference. If the query is still processing, keep the original intent and the reconciliation entry point. Only when the server explicitly supports idempotent replay of the same intent may the original key and payload be reused per contract. If the user changed the product or quantity, re-confirm.

## Rationale and typical failure consequences

- **Misreporting `503` or disconnection as "definitely not submitted" causing duplicate orders**: a reverse proxy or gateway disconnects upstream after the application node has stored and charged; the browser receives `503` or a network error. If the frontend classifies it as `rejected` and prompts "submission failed, please retry", the user's next click directly creates two orders or a double charge;
- **Timing only the `fetch()` stage causing a permanent hang on slow body reads**: the server quickly emits HTTP 200 headers, then the body stream stalls; if `clearTimeout` runs when `await fetch()` ends, the application hangs forever on `await response.text()` and the busy state, forcing the user to refresh and resubmit;
- **Allowing retry merely because an idempotency-key header was carried**: if the back-end API does not actually persist and compare `Idempotency-Key`, the frontend blindly treating "header sent" as "idempotent" and resending the request likewise causes duplicate writes.

## Positive example

`safeToRetryWithSameKey` reports eligibility when the result is returned. The window may close while waiting for a receipt. Check it again before resending. The constructor throws `RangeError` for non-finite or non-positive `timeoutMs` or `intentTtlMs`.

In this example, `201` with `{ accepted: true, orderId }` confirms creation, where `orderId` is a non-blank string. The server guarantees that on insufficient stock it returns, before writing, `422` with `{ accepted: false, code: "OUT_OF_STOCK", message }`, where `message` is a non-blank string. Both receipts are closed structures. The example also requires an idempotency key of at least 8 characters after trimming leading/trailing whitespace to be usable for controlled retry; this length is an example constraint. Verify other combinations first. The example submitter is created per form lifecycle, saves only the payload digest and first-registration time for used keys, with a retention period (default 10 minutes, which must not exceed the server's idempotency commitment window). Expiry is fixed at first registration and retries never extend it; after expiry, resubmitting the same key is blocked and must reconcile first and then use a new key — once the server commitment lapses, a same-key resend may be treated as a new intent and stored twice, so the local record must not renew itself through retries. Serialization/request-header construction failure is a `request-error` where the request was not sent, kept separate from network-unconfirmed. A new intent must change the key, even if the body is identical. Only within the server's idempotency commitment window, with the original intent and body both unchanged, may the caller perform controlled retry per policy.

```ts
export type TimeoutStage = 'headers' | 'body';

export class TimeoutError extends Error {
  public readonly timeoutMs: number;
  public readonly stage: TimeoutStage;

  public constructor(timeoutMs: number, stage: TimeoutStage) {
    super(
      stage === 'headers'
        ? `请求等待响应头超过 ${timeoutMs}ms 未返回`
        : `读取响应体超过 ${timeoutMs}ms 未完成`
    );
    this.name = 'TimeoutError';
    this.timeoutMs = timeoutMs;
    this.stage = stage;
  }
}

export type FetchLike = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Total-timeout wrapper covering "wait for response headers + read the full response body":
 * - Fully preserves the external AbortSignal's aborted/reason semantics;
 * - Releases the timer and event listener in `finally` only after the body has been read, so a slow body read cannot escape the timeout.
 */
export async function fetchAndReadTextWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
  fetchImpl: FetchLike = (...args) => globalThis.fetch(...args),
  acceptHeaders?: (response: Response) => boolean
): Promise<{
  readonly response: Response;
  readonly rawText: string;
  readonly headersRejected: boolean;
}> {
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
    throw new RangeError('timeoutMs 须为正的有限毫秒数');
  }
  const controller = new AbortController();
  const externalSignal = init.signal;
  let stage: TimeoutStage = 'headers';

  if (externalSignal?.aborted) throw externalSignal.reason;
  let stop!: (reason: unknown) => void;
  const stopped = new Promise<never>((_resolve, reject) => {
    stop = (reason) => {
      reject(reason);
      controller.abort(reason);
    };
  });
  const onExternalAbort = (): void => stop(externalSignal?.reason);
  externalSignal?.addEventListener('abort', onExternalAbort, { once: true });
  const timerId = setTimeout(() => stop(new TimeoutError(timeoutMs, stage)), timeoutMs);

  try {
    const response = await Promise.race([
      fetchImpl(url, { ...init, signal: controller.signal }),
      stopped
    ]);
    // Check the header contract (e.g. media type) before reading the body (see FE-API-001); on mismatch, don't read the body at all
    if (acceptHeaders && !acceptHeaders(response)) {
      response.body?.cancel().catch(() => undefined);
      return { response, rawText: '', headersRejected: true };
    }
    stage = 'body';
    const rawText = await Promise.race([response.text(), stopped]);
    return { response, rawText, headersRejected: false };
  } finally {
    clearTimeout(timerId);
    externalSignal?.removeEventListener('abort', onExternalAbort);
  }
}

export type OrderSubmissionResult =
  | { readonly status: 'submitted'; readonly orderId: string; readonly message: string }
  | { readonly status: 'intent-conflict'; readonly message: string }
  | { readonly status: 'duplicate-blocked'; readonly message: string }
  | {
      readonly status: 'rejected';
      readonly kind: 'business-rejected';
      readonly httpStatus: number;
      readonly code?: string;
      readonly message: string;
    }
  | {
      readonly status: 'outcome-uncertain';
      readonly reason: 'timeout' | 'network' | 'server-http' | 'unexpected-response';
      readonly stage?: TimeoutStage;
      readonly httpStatus?: number;
      readonly safeToRetryWithSameKey: boolean;
      readonly message: string;
    }
  | {
      readonly status: 'outcome-uncertain';
      readonly cause: 'caller-abort';
      readonly reason: unknown;
      // Same rule as the other unconfirmed branches: true only if the server is genuinely idempotent for the same key + payload — never hard-code false just because the caller cancelled
      readonly safeToRetryWithSameKey: boolean;
      readonly message: string;
    }
  | { readonly status: 'request-error'; readonly message: string }
  | { readonly status: 'aborted'; readonly reason: unknown; readonly message: string };

export interface OrderSubmitOptions {
  readonly timeoutMs?: number;
  readonly fetchImpl?: FetchLike;
  /** May be true only when the server contractually implements true idempotency-store validation; never infer it from the mere presence of a request header */
  readonly serverIdempotencyGuaranteed?: boolean;
  /** The intent retry window starts at first registration and must not exceed the server's idempotency commitment window; expired records remain as tombstones for the submitter (form) lifetime and block same-key reuse, so reconcile before using a new key; store only a payload digest, never the body */
  readonly intentTtlMs?: number;
}

export interface OrderSubmitCallOptions {
  readonly idempotencyKey?: string;
  readonly signal?: AbortSignal;
}

export function createOrderSubmitter(
  submitUrl: string,
  options: OrderSubmitOptions = {}
): {
  readonly isInFlight: () => boolean;
  readonly submit: (
    payload: Record<string, unknown>,
    callOptions?: OrderSubmitCallOptions
  ) => Promise<OrderSubmissionResult>;
} {
  const timeoutMs = options.timeoutMs ?? 10_000;
  // NaN/Infinity/non-positive values must fail loudly here: a NaN TTL makes expiresAt
  // NaN so the expiry check is never true (the tombstone neither expires nor blocks),
  // and a NaN timeout is treated by setTimeout as 0 and fires immediately
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
    throw new RangeError('timeoutMs 须为正的有限毫秒数');
  }
  const fetchImpl = options.fetchImpl ?? ((...args) => globalThis.fetch(...args));
  const serverIdempotencyGuaranteed = options.serverIdempotencyGuaranteed === true;
  const intentTtlMs = options.intentTtlMs ?? 10 * 60_000;
  if (!Number.isFinite(intentTtlMs) || intentTtlMs <= 0) {
    throw new RangeError('intentTtlMs 须为正的有限毫秒数');
  }
  const intents = new Map<
    string,
    { readonly digest: string; readonly firstSeenAt: number; readonly expiresAt: number }
  >();
  const digestOf = (body: string): string => {
    // This example uses a length+FNV digest to avoid retaining the request body long-term; in production use a collision-resistant digest (e.g. SHA-256)
    let hash = 0x811c9dc5;
    for (let i = 0; i < body.length; i += 1) {
      hash ^= body.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193);
    }
    return `${body.length}:${(hash >>> 0).toString(16)}`;
  };
  // Intent records live as long as the submitter (form): expired ones stay as tombstones blocking same-key reuse
  let inFlight = false;

  return {
    isInFlight: () => inFlight,

    async submit(payload, callOptions = {}): Promise<OrderSubmissionResult> {
      // Compliant 1: lock synchronously before the first await, blocking rapid double-clicks, repeated Enter presses, and programmatic re-entry
      if (inFlight) {
        return { status: 'duplicate-blocked', message: '订单正在提交中，请勿重复点击' };
      }

      inFlight = true; // Set before serialization, so a re-entrant payload toJSON cannot bypass the guard
      const externalSignal = callOptions.signal;
      if (externalSignal?.aborted) {
        inFlight = false;
        return {
          status: 'aborted',
          reason: externalSignal.reason,
          message: '提交已在发起前取消'
        };
      }

      const trimmedKey = callOptions.idempotencyKey?.trim() ?? '';

      // Staged (with FE-API-001): serialization and header construction finish before the request is sent;
      // errors thrown there (circular references, BigInt, invalid header values) are request-error — nothing was sent, so never treat them as an unconfirmed network outcome
      let body: string;
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      try {
        body = JSON.stringify(payload);
        // JSON.stringify may execute payload.toJSON; recheck after serialization so synchronous cancellation occurs before dispatch
        if (externalSignal?.aborted) {
          inFlight = false;
          return {
            status: 'aborted',
            reason: externalSignal.reason,
            message: '提交已在发起前取消'
          };
        }
        if (body === undefined) throw new TypeError('Payload has no JSON representation');
        if (trimmedKey.length > 0) headers['Idempotency-Key'] = trimmedKey;
        new Request(submitUrl, { method: 'POST', headers, body }); // Pre-check URL and headers together: an invalid URL throws here as request-error, never reaching the network catch (Node requires an absolute URL)
      } catch {
        inFlight = false;
        return { status: 'request-error', message: '请求构造失败，未发出请求，请修正提交内容' };
      }

      const now = Date.now();
      let intentExpiresAt = 0;
      if (trimmedKey.length > 0) {
        const existing = intents.get(trimmedKey);
        if (existing && existing.digest !== digestOf(body)) {
          inFlight = false;
          return { status: 'intent-conflict', message: '提交内容已变更，新意图请使用新键' };
        }
        if (existing && existing.expiresAt <= now) {
          // The server idempotency commitment may have lapsed: resending the same key could be treated as a new intent and stored twice; reconcile first, then use a new key
          inFlight = false;
          return {
            status: 'intent-conflict',
            message: '幂等意图已过期，请先核实订单记录，确认后使用新键重新提交'
          };
        }
        if (existing) {
          intentExpiresAt = existing.expiresAt;
        } else {
          // Expiry is fixed at first registration; retries never extend it — local retention must not renew itself indefinitely
          intentExpiresAt = now + intentTtlMs;
          intents.set(trimmedKey, {
            digest: digestOf(body),
            firstSeenAt: now,
            expiresAt: intentExpiresAt
          });
        }
      }
      // The intent can expire while awaiting a receipt. Check at result time and again before resending.
      const canRetryNow = () =>
        serverIdempotencyGuaranteed && trimmedKey.length >= 8 && intentExpiresAt > Date.now();
      try {
        const { response, rawText, headersRejected } = await fetchAndReadTextWithTimeout(
          submitUrl,
          {
            method: 'POST',
            headers,
            body,
            redirect: 'error', // Example contract: write endpoints do not follow redirects; decide per endpoint contract in general projects — do not copy this as a universal rule
            signal: externalSignal
          },
          timeoutMs,
          fetchImpl,
          (res) => {
            // Statuses outside the contract (5xx, other 4xx/2xx) never get their body read: reading
            // first would let a slow/hanging 500 body misreport as timeout or disconnect.
            // Agreed statuses get the media-type check before the body read (with FE-API-001)
            if (res.status !== 201 && res.status !== 422) return false;
            const mediaType = (res.headers.get('content-type') ?? '')
              .split(';', 1)[0]
              ?.trim()
              .toLowerCase();
            return mediaType === 'application/json' || mediaType?.endsWith('+json') === true;
          }
        );
        const safeToRetryWithSameKey = canRetryNow();

        // Compliant 2: 5xx (including 503) and other non-contract statuses are never classified as "definitely not executed"
        if (response.status >= 500) {
          return {
            status: 'outcome-uncertain',
            reason: 'server-http',
            httpStatus: response.status,
            safeToRetryWithSameKey,
            message: safeToRetryWithSameKey
              ? `服务端暂不可用（HTTP ${response.status}），结果未确认，请先核实订单记录，必要时沿用同一幂等键受控重试`
              : `服务端返回 HTTP ${response.status}，提交结果暂未确认，请先刷新订单列表核实，切勿盲目重复提交`
          };
        }

        // Compliant 3: verify status code and receipt as a pair; 204 or another unexpected status must not be blindly treated as confirmed creation
        if (response.status !== 201 && response.status !== 422) {
          return {
            status: 'outcome-uncertain',
            reason: 'unexpected-response',
            httpStatus: response.status,
            safeToRetryWithSameKey,
            message: `服务端返回非预期响应（HTTP ${response.status}），无法确认订单创建回执，请先刷新订单列表核实`
          };
        }

        if (headersRejected) {
          return {
            status: 'outcome-uncertain',
            reason: 'unexpected-response',
            httpStatus: response.status,
            safeToRetryWithSameKey,
            message: '服务端回执媒体类型不是 JSON，无法确认订单创建结果，请先刷新核实'
          };
        }

        if (rawText.trim().length === 0) {
          return {
            status: 'outcome-uncertain',
            reason: 'unexpected-response',
            httpStatus: response.status,
            safeToRetryWithSameKey,
            message: `服务端返回非预期响应（HTTP ${response.status}），无法确认订单创建回执，请先刷新订单列表核实`
          };
        }

        let parsed: unknown;
        try {
          parsed = JSON.parse(rawText) as unknown;
        } catch {
          return {
            status: 'outcome-uncertain',
            reason: 'unexpected-response',
            httpStatus: response.status,
            safeToRetryWithSameKey,
            message: '服务端响应体不是合法 JSON，无法确认订单创建结果，请先刷新核实'
          };
        }

        if (
          response.status === 422 &&
          isRecord(parsed) &&
          Object.keys(parsed).length === 3 &&
          parsed.accepted === false &&
          parsed.code === 'OUT_OF_STOCK' &&
          typeof parsed.message === 'string' &&
          parsed.message.trim().length > 0
        ) {
          return {
            status: 'rejected',
            kind: 'business-rejected',
            httpStatus: response.status,
            code: parsed.code,
            message: parsed.message
          };
        }

        if (
          response.status === 201 &&
          isRecord(parsed) &&
          Object.keys(parsed).length === 2 &&
          parsed.accepted === true &&
          typeof parsed.orderId === 'string' &&
          parsed.orderId.trim().length > 0
        ) {
          return {
            status: 'submitted',
            orderId: parsed.orderId,
            message: `订单 ${parsed.orderId} 提交成功`
          };
        }

        return {
          status: 'outcome-uncertain',
          reason: 'unexpected-response',
          httpStatus: response.status,
          safeToRetryWithSameKey,
          message: '订单回执缺少有效确认字段，请先刷新列表核实后再操作'
        };
      } catch (error: unknown) {
        const safeToRetryWithSameKey = canRetryNow();
        // Compliant 4: distinguish caller-initiated cancellation first and preserve its reason as-is
        if (externalSignal?.aborted) {
          return {
            status: 'outcome-uncertain',
            cause: 'caller-abort',
            reason: externalSignal.reason,
            safeToRetryWithSameKey,
            message: safeToRetryWithSameKey
              ? '已停止等待，订单提交结果未确认，请先核实订单记录，必要时沿用同一幂等键受控重试'
              : '已停止等待，订单提交结果未确认，请先核实订单记录，切勿重复提交'
          };
        }
        if (error instanceof TimeoutError) {
          return {
            status: 'outcome-uncertain',
            reason: 'timeout',
            stage: error.stage,
            safeToRetryWithSameKey,
            message: safeToRetryWithSameKey
              ? `${error.message}，结果未确认，请先核实订单记录，必要时沿用同一幂等键受控重试`
              : `${error.message}，提交结果暂未确认，请刷新订单列表核实后再决定是否重新下单`
          };
        }
        // A dropped connection / transport failure is likewise an unconfirmed outcome; never classify it as a definite rejection
        return {
          status: 'outcome-uncertain',
          reason: 'network',
          safeToRetryWithSameKey,
          message: safeToRetryWithSameKey
            ? '网络连接中断，结果未确认，请先核实订单记录，必要时沿用同一幂等键受控重试'
            : '网络连接中断，服务端处理结果暂未确认，请先刷新订单列表核实，切勿盲目重复提交'
        };
      } finally {
        // Compliant 5: every exit path reliably unlocks, so a later legitimate new intent can still be submitted
        inFlight = false;
      }
    }
  };
}
```

The two timeout messages distinguish waiting for headers from reading the body. The request timeout (`timeoutMs`) and the retention period for the submission key (`intentTtlMs`) must each be a positive, finite number of milliseconds.

- Before sending, the form reports a submission already in progress, cancellation, or a request it could not build. Changed content needs a new key. If the key has expired, check the order records before submitting again with a new key.
- 订单 … 提交成功 means “Order … submitted successfully.” An unexpected HTTP status, a non-JSON media type, malformed JSON, or missing confirmation fields prompts the user to refresh and check the order list.
- 结果未确认 means “Outcome unconfirmed.” If the server is unavailable, the connection drops, or the caller stops waiting, check the order records first. Only the branch that permits a controlled retry tells the user to reuse the same key. Otherwise, check the order list before deciding whether to submit again.

## Negative example

```ts
// Violation 1: no synchronous re-entry lock; rapid double-clicks or repeated Enter presses send multiple concurrent POSTs
// Violation 2: no timeout bound on response headers/body; a slow network can hang forever
// Violation 3: treats 503 and dropped connections as safely retryable failures and blindly retries 3 times in a loop, easily causing duplicate charges
export async function submitPaymentUnsafe(orderId: string, amount: number): Promise<Response> {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const response = await fetch('/api/payments/charge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId, amount })
      });
      if (response.ok) {
        return response;
      }
    } catch {
      // Silently blind-retrying a non-idempotent write risks serious duplicate charges
    }
  }
  throw new Error('支付失败');
}
```

支付失败 means “Payment failed.” A missing receipt alone cannot establish that outcome.

## Exceptions and non-applicability

- Write APIs where the server has explicitly contractually implemented and validated `Idempotency-Key` (same key + same payload reuses the result, same key + different payload rejects the conflict) may perform controlled retry per a backoff policy, provided the same submission intent reuses the same idempotency key, but synchronous re-entry protection and a single-attempt timeout ceiling must still be retained.
- Long connections and large-volume transfers (SSE, WebSocket, chunked file upload, large-file streaming download) should not use a short fixed total-request timeout; split it into first-byte/header timeout, per-chunk timeout, or heartbeat idle timeout, and provide the user an active cancellation channel.
- Pure read-only idempotent queries (such as `Rule Explorer`'s and the Angular sample's `GET index.json`) carry no non-idempotent duplicate-write financial-loss risk, but ordinary read APIs must still set explicit timeout boundaries and stale-result protection (see `FE-ASYNC-001`).

## Verification and coverage boundaries

Have the server complete the write, then interrupt the receipt. Check the page does not announce failure and induce buying again, and that after recovery the original order is found with only one authoritative record. Counting clicks alone cannot prove server-side deduplication.

- **Automated positive-example testing and sample verification (`partial`)**:
  - `tests/unit/doc-examples.test.ts` directly extracts and runs this rule's positive example, verifying item by item `201` confirmed success, `204` unexpected empty response, `422` with the agreed stock-rejection receipt, conflicting receipts and unagreed `4xx`, `503` and uncertain `5xx`, connection disconnection, response-header timeout, response-body slow-read timeout, a local HTTP service first recording the write then cancelling at the header-wait and body-read stages, zero requests on pre-initiation cancellation, original reason and listener cleanup, concurrent duplicate-submission interception, unlocking after failure, the `safeToRetryWithSameKey` distinction with/without a server idempotency contract, and subsequent new-intent recovery;
  - This repository's `Rule Explorer` (`examples/rule-explorer/src/loader.ts`) and the four framework samples have aligned implementations and real Chromium verification for read-only fetch timeout, submission re-entry locking, and form/API contracts respectively.
- **Manual review boundary**: static code analysis cannot automatically prove whether a remote server API truly implements idempotency storage and concurrent uniqueness constraints; this must be verified during front-end/back-end contract review and integration testing.
