## Requirements

First check which HTTP statuses, media types, and empty-body conventions the endpoint allows, then parse the payload and validate business fields and their relationships. Hand the parsed business result to the page. A `200` may carry a business rejection; a `202` may mean only that a task was accepted. An empty list, a validation failure, not-yet-complete, and explicit success each needs its own explicit criterion. Handle downloads per `FE-API-008`.

1. When consuming external data with `fetch()`, **layer error handling by the reliably observable execution stages in the WHATWG Fetch and DOM specifications**. Do not rely on regexes over browser or Node English error messages as a platform contract (the error-category identifiers below are a Lingxiao-edition engineering convention, not a WHATWG-mandated enumeration):
   - **Request construction and parameter errors (`request-error`)**: validate business parameters first (such as the rule ID format), then explicitly run `new Request(url, init)`. Exceptions thrown while constructing the Request (invalid URLs such as `http://[`, forbidden or invalid HTTP methods such as `TRACE`/`BAD METHOD`, `GET`/`HEAD` carrying a `body`, invalid request headers, etc.) are all classified as `request-error`;
   - **Active cancellation (preserve the original `AbortSignal` `reason`)**: following the WHATWG Fetch `#dom-global-fetch` steps, check `signal.aborted` after `new Request(...)`, before sending, and in the `fetch()`/`response.text()` exception branches, and rethrow `signal.reason` as-is (supporting arbitrary custom reasons such as `AbortSignal.abort(new Error('...'))` and strings, as well as the default `AbortError`). **Never misreport a custom abort reason as a network failure or request-construction error**;
   - **Request sending and transport failure (`network`)**: when `new Request(url, init)` succeeded and nothing was aborted, yet `fetch(request)` still rejects with a non-abort exception (disconnection, DNS failure, TLS handshake failure, connection reset, CORS or CSP blocking), classify all of them as `network`. Per the WHATWG Fetch specification, the platform deliberately returns an opaque `TypeError` for these failures and JS cannot reliably subdivide the specific transport cause; do not fabricate subdivided classification by matching engine English message text;
   - **Unexpected HTTP status (`http`)**: do not treat every non-`200` as an error (judge `201`, `204`, etc. by contract); but for APIs required to return a JSON body, explicitly check `response.ok` (`200–299`) and reject null-body statuses such as `204`, `205`, and `304`;
   - **Media type that does not match the contract (`invalid-contract`)**: after the status passes and before reading the body, check `Content-Type` against the API contract: the contract-declared media type (including `+json` suffix types) and parameter allowlist must be checked item by item; a missing header or contract mismatch means rejection, and even if the bytes happen to be valid JSON they must not be displayed or cached. Whether parameters are allowed, and which values, is decided by each API's contract, not a universal rule.
   - **Response body read failure (`body-read`)**: after receiving the expected HTTP response, run `await response.text()` separately to read the body; if a stream interruption or unavailable body throws a non-abort exception, classify it as `body-read` and **do not misreport it as "invalid JSON"**;
   - **JSON syntax error (`invalid-json`)**: after the body is fully read, run `JSON.parse(rawText)` separately; parse failure is classified as `invalid-json`;
   - **Data structure and business invariants not matching (`invalid-contract`)**: treat the payload as `unknown` first, and let it enter the state layer only after validation by a layered runtime parser:
     - **Contract layer**: use the API's formal contract (JSON Schema or an equivalent runtime parser) to fully validate required fields, types, regexes/enums, and whether extra fields are allowed; the counting basis for length constraints (code points / code units / grapheme clusters) must match the contract definition and be stated — **never substitute a counting method with a different basis from the contract** — and do not silently apply Unicode normalization or alter the original text;
     - **Business-invariant layer**: on top of the contract layer, validate cross-field relationships (such as the returned identifier matching the request target, identifiers being unique within a collection, summary counts aligning with details, whitespace-only not counting as valid content). These constraints belong to each product's own business rules and must be recorded explicitly in the contract or code; do not pass them off as a universal standard.

   > **Sample-specific constraints (Rule Explorer, this repository's sample only, not a universally mandatory rule)**: `index.json` and `rules/<id>.json` accept only `application/json`, optionally with one `charset=utf-8` parameter (the value may be double-quoted, case-insensitive); a missing header, another type, or extra parameters are all rejected; both read entry points use `cache: 'no-store'`. The contract files are `schemas/rule-detail.schema.json` and `schemas/rule-index.schema.json` (`additionalProperties: false`); `minLength` counts Unicode code points (JSON Schema Draft-07 §6.3.2, aligned with this repository's pinned Ajv 8.20.0 default `ucs2length`) — do not substitute `String.length`. Additional business constraints: reject whitespace-only strings (including `U+3000`); fields with length thresholds must still reach the threshold number of code points after `trim()` (16 field positions in total, such as `titleZh`/`titleEn` at least 4 and `summaryEn` at least 12); and validate index ID uniqueness, `compactId`/`detailPath` alignment, `levelCounts` distribution alignment, and `payload.id === expectedRuleId`. These constraints are enforced consistently in three places: source-document validation, the generator, and the runtime parser. Downstream projects should borrow only the layering method and must not treat the above file names, regexes, and thresholds as universal requirements.

2. **Never use a TypeScript `as` type assertion alone in place of runtime validation**; any data judged invalid by the formal JSON Schema **must not** be accepted by the runtime parser, and the formal Schema must not be weakened to accommodate a lax parser. At the same time, any source data violating the additional non-blank business constraints must be rejected at generation time, ensuring valid generated artifacts load stably at runtime and in the browser.

## Rationale and typical failure consequences

Per the WHATWG Fetch standard (`2.2.3 Statuses`, `5.3 Body mixin`, `5.4 Request class`, `5.5 Response class`, `5.6 Fetch methods`) and the WHATWG DOM standard (`AbortSignal`):

- `fetch(input, init)` calls `new Request(input, init)` as its very first step before sending; if the `Request` construction stage is not separated out explicitly and every `TypeError` thrown by `fetch()` is guessed at with English error-message regexes ("was it a URL or method error?"), differing English wording across browser/Node versions causes misjudgment (for example missing `TRACE` or illegal method names), mixing caller programming errors into "network anomalies";
- The rejection reason produced by `AbortSignal.abort(new Error('test'))` is an ordinary `Error` (`name === 'Error'`, not `'AbortError'`); checking only `error.name === 'AbortError'` while ignoring `signal.aborted` / `signal.reason` misreports normal cancellation as a network failure;
- On `404` or `500`, `fetch()` still resolves, while `204`/`205`/`304` are no-body statuses, so calling `response.json()` directly mixes in syntax or empty-body errors;
- Calling `response.json()` couples stream-read interruption (`TypeError`) with illegal JSON in the byte stream (`SyntaxError`) into the same step;
- TypeScript's `as RuleDetailDocument` is completely erased after compilation; if runtime length validation mistakenly uses `String.length` (UTF-16 code-unit count), `"𠮷规则"` (3 code points, UTF-16 length 4) or `"😀😀"` (2 code points, UTF-16 length 4), which contain supplementary-plane characters, would be rejected by the Ajv Schema yet wrongly accepted at runtime. Conversely, if the `trim()` non-blank length constraint is added only on the client without synchronized validation in source documents and the generator, `" 规则检"` with a leading space (originally 4 code points, 3 after trim) passes generation yet fails to load in the browser at runtime.

## Positive example

The example below is adapted from this repository's `examples/rule-explorer/src/loader.ts` (a sample implementation depending on the in-repo `parseRuleDetailDocument`, not directly portable; a portable minimal parser shape is `parseMinimalDetail` at the end of the code block). The timeout is a race that stops waiting (the same approach as `FE-API-002`): even if the transport layer ignores the cancellation signal, the caller stops waiting at the deadline, but the underlying request may still continue, and unconfirmed-outcome judgment for writes still follows `FE-API-002`. Cancellation is always judged by `signal.aborted`/`signal.reason`, not the error name `AbortError` alone — an `AbortError` not produced by this signal must not be passed off as this cancellation. Both index and detail specify `cache: 'no-store'` when calling `fetchJsonChecked`; the detail is used as the example below. Do not pass bare `globalThis.fetch` as `fetchImpl`: unbound `fetch` throws Illegal invocation in browsers, so pass a wrapper `(...args) => globalThis.fetch(...args)` (as in FE-API-002); in Node, `new Request` requires an absolute URL, and a relative URL lands in `request-error` at construction. The sample actually controls the total timeout inside the loader and distinguishes waiting for headers from reading the body. The example directly calls the production detail parser `parseRuleDetailDocument` from `examples/rule-explorer/src/contracts.ts` (executing Schema `minLength` by Unicode code points plus the Lingxiao-edition non-blank business constraints; `tests/unit/contracts.test.ts` extracts and compiles/runs this positive example directly from the generated JSON for this rule, verifying its stage error classification and the boundary behavior of **11 detail field positions** match the production `fetchRuleDetailChecked`; the remaining **5 index field positions** and index business invariants are independently covered by the same test file calling the production `parseRuleIndexDocument` directly, and the production detail and index parsers together cover all 16 length-threshold field positions):

```ts
import { RULE_ID_RE, parseRuleDetailDocument } from './contracts.js';
import { RuleDataError, type RuleDetailDocument } from './types.js';

export type FetchLike = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

function getAbortReason(signal: AbortSignal, fallbackCause?: unknown): unknown {
  if (signal.reason !== undefined) {
    return signal.reason;
  }
  if (fallbackCause !== undefined) {
    return fallbackCause;
  }
  return new DOMException('The operation was aborted.', 'AbortError');
}

export async function fetchJsonChecked(
  fetchImpl: FetchLike,
  url: string,
  init?: RequestInit,
  targetId?: string
): Promise<unknown> {
  // Stage 1: Request construction (WHATWG Fetch #dom-global-fetch Step 2; do not rely on regexes over English error messages)
  let request: Request;
  try {
    request = new Request(url, init);
  } catch (cause) {
    throw new RuleDataError(
      'request-error',
      targetId
        ? `构造规则 ${targetId} 详情请求失败：请求地址、方法、头或参数非法`
        : '构造规则索引请求失败：请求地址、方法、头或参数非法', // kept verbatim: "Failed to build the rule-<id>-detail / rule-index request: invalid URL, method, headers, or parameters"
      { targetId, cause }
    );
  }

  // Stage 2: Pre-abort check (WHATWG Fetch #dom-global-fetch Step 4; preserve the custom abort reason)
  const signal = init?.signal ?? request.signal;
  if (signal.aborted) {
    throw getAbortReason(signal);
  }

  // Stage 3: Send the request (the Fetch standard rejects network/DNS/TLS/CORS/CSP failures uniformly with an opaque TypeError; they cannot be reliably distinguished)
  let response: Response;
  try {
    response = await fetchImpl(request);
  } catch (cause) {
    if (signal.aborted) {
      throw getAbortReason(signal, cause);
    }
    // An AbortError not produced by this signal is not treated as cancellation here; classify it as a transport failure
    if (cause instanceof RuleDataError) {
      throw cause;
    }
    throw new RuleDataError(
      'network',
      targetId
        ? `请求发送或传输失败，无法获取规则 ${targetId} 详情`
        : '请求发送或传输失败，无法获取规则索引', // kept verbatim: "Send/transport failed; could not fetch the rule <id> detail / rule index"
      { targetId, cause }
    );
  }

  // Stage 4: HTTP status contract (this app's JSON endpoints require HTTP 2xx with a response body; explicitly reject 204/205/304)
  if (
    !response.ok ||
    response.status === 204 ||
    response.status === 205 ||
    response.status === 304
  ) {
    throw new RuleDataError(
      'http',
      targetId
        ? `规则 ${targetId} 详情请求返回非预期 HTTP 状态 ${response.status}`
        : `规则索引请求返回非预期 HTTP 状态 ${response.status}`, // kept verbatim: "Rule <id> detail / rule index request returned unexpected HTTP status …"
      { httpStatus: response.status, targetId }
    );
  }

  // Both static endpoints accept only application/json, optionally with one UTF-8 charset parameter.
  const contentType = response.headers.get('Content-Type');
  if (
    !contentType ||
    !/^application\/json(?:[ \t]*;[ \t]*charset=(?:utf-8|"utf-8"))?$/i.test(contentType)
  ) {
    // Abandon the unread stream; a cleanup failure must not mask the original contract error.
    response.body?.cancel().catch(() => undefined);
    const target = targetId ? `规则 ${targetId} 详情` : '规则索引'; // kept verbatim: "rule <id> detail" / "rule index"
    throw new RuleDataError('invalid-contract', `${target}的 Content-Type 缺失或不符合 JSON 契约`, {
      // kept verbatim: "<target>'s Content-Type is missing or violates the JSON contract"
      targetId
    });
  }

  // Stage 5: Read the response body as text (separate stream-interruption TypeErrors from later JSON SyntaxErrors, preserving abort semantics)
  let rawText: string;
  try {
    rawText = await response.text();
  } catch (cause) {
    if (signal.aborted) {
      throw getAbortReason(signal, cause);
    }
    throw new RuleDataError(
      'body-read',
      targetId
        ? `读取规则 ${targetId} 详情响应体失败（连接中断或响应流异常）`
        : '读取规则索引响应体失败（连接中断或响应流异常）', // kept verbatim: "Failed to read the rule <id> detail / rule index response body (connection dropped or stream error)"
      { targetId, cause }
    );
  }

  // Stage 6: Parse the JSON
  try {
    return JSON.parse(rawText) as unknown;
  } catch (cause) {
    throw new RuleDataError(
      'invalid-json',
      targetId
        ? `规则 ${targetId} 详情响应不是合法的 JSON 格式`
        : '规则索引响应不是合法的 JSON 格式', // kept verbatim: "The rule <id> detail / rule index response is not valid JSON"
      { targetId, cause }
    );
  }
}

export async function fetchRuleDetailChecked(
  fetchImpl: FetchLike,
  url: string,
  expectedRuleId: string,
  signal?: AbortSignal
): Promise<RuleDetailDocument> {
  if (!RULE_ID_RE.test(expectedRuleId)) {
    throw new RuleDataError('request-error', `请求的规则编号格式非法：${expectedRuleId}`, {
      // kept verbatim: "Malformed rule ID requested: …"
      targetId: expectedRuleId
    });
  }
  // The caller puts one deadline around the whole JSON request and releases resources only once reading and parsing are done.
  const controller = new AbortController();
  if (signal?.aborted) throw signal.reason;
  // Stop waiting on time, by racing (as in FE-API-002): the caller gives up on schedule even if the transport ignores the abort signal
  let stop!: (reason: unknown) => void;
  const stopped = new Promise<never>((_resolve, reject) => {
    stop = (reason) => {
      reject(reason);
      controller.abort(reason);
    };
  });
  const cancel = () => stop(signal?.reason);
  signal?.addEventListener('abort', cancel, { once: true });
  const timer = setTimeout(() => stop(new DOMException('详情加载超时', 'TimeoutError')), 8_000); // message kept verbatim: "Detail load timed out"
  try {
    const payload = await Promise.race([
      fetchJsonChecked(
        fetchImpl,
        url,
        { signal: controller.signal, cache: 'no-store' },
        expectedRuleId
      ),
      stopped
    ]);
    return parseRuleDetailDocument(payload, expectedRuleId);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', cancel);
  }
}

// Portable minimal parser shape: no dependency on this repo's Schema files; unknown in, validated value out
export function parseMinimalDetail(
  payload: unknown,
  expectedId: string
): { readonly id: string; readonly title: string } {
  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
    throw new Error('详情响应不是对象'); // kept verbatim: "Detail response is not an object"
  }
  const record = payload as Record<string, unknown>;
  if (record.id !== expectedId || typeof record.title !== 'string' || !record.title.trim()) {
    throw new Error('详情响应字段无效或编号不匹配'); // kept verbatim: "Detail response has invalid fields or a mismatched ID"
  }
  return { id: expectedId, title: record.title };
}
```

## Negative example

```ts
export async function fetchRuleDetailUnsafe(url: string): Promise<RuleDetailDocument> {
  // Violation 1: no separate Request-construction stage, and the AbortSignal's custom reason is ignored
  const response = await fetch(url);
  // Violation 2: skips HTTP status, empty-body, and Content-Type checks, accepting even JSON labeled text/html
  // Violation 3: does not separate stream-read errors from JSON syntax errors, and relies on a TypeScript `as` assertion alone, skipping full Schema constraints and ID-match validation
  const data = (await response.json()) as RuleDetailDocument;
  return data;
}
```

## Exceptions and non-applicability

- APIs agreed to return `204 No Content` (such as successful deletion) or `205 Reset Content` should have the contract explicitly allow the corresponding status code and skip JSON body parsing. If the application handles conditional reads itself and directly receives `304 Not Modified`, data may be recovered from cache only when a matching reusable representation exists. Without cache, re-fetch or report an anomaly; do not treat `304` as new JSON or an empty list.
- Local constants statically bundled inline into code by build tools with build-time Schema validation already done are not runtime external network responses; but static JSON read on demand over same-origin HTTP requests (such as this repository's `index.json` and `rules/<id>.json`) is still an external response and must observe this rule.

## Verification and coverage boundaries

- **Static type checking (`type`)**: `tsconfig.app.json` (`strict: true`) together with `examples/rule-explorer/src/contracts.ts` and `loader.ts` prevents un-narrowed `unknown` response payloads from flowing directly into business state and the view layer at compile time.
- **Unit tests and documentation positive-example compile-and-run (`unit`)**:
  - `tests/unit/contracts.test.ts` directly calls the production detail parser `parseRuleDetailDocument` (covering **11 detail field positions**) and the production index parser `parseRuleIndexDocument` (covering **5 index field positions**), together covering all **16** length-threshold field positions for Ajv 8.20.0 `minLength` Unicode code-point boundaries, non-blank business constraints, and business invariants; it also extracts, compiles, and runs this rule's positive example from the generated `generated/explorer/rules/FE-API-001.json` (index via `fetchJsonChecked`, detail via `fetchRuleDetailChecked`), verifying its stage error classification and the above **11 detail field positions** match the production implementation (this rule's detail positive example does not directly cover the 5 index field positions).
  - `tests/unit/handbook-validation.test.ts` verifies that `scripts/lib/rule-validator.mjs` and `scripts/lib/generator-core.mjs` synchronously reject non-blank business length violations (including whitespace-only fields such as `verification.checkers[].ruleKey`) at source-document validation and generation stages, staying bidirectionally consistent with the runtime parser.
- **Real-browser tests (`browser`)**:
  - **Normal real generated-file loading**: `tests/e2e/rule-explorer.real.spec.ts` loads the project's actually generated `index.json` and all published rules' `rules/*.json` over same-origin HTTP in real Playwright Chromium (no network Mock, default `Desktop Chrome` `1280×720` viewport plus `1280px`/`320px` responsive-reflow cases);
  - **Media type and caching**: `tests/e2e/rule-explorer.async.spec.ts` has a local HTTP service return cacheable identical valid bytes, separately checking that index and detail reject `text/html` or missing-header responses, that retry genuinely requests again, and that `application/json; charset=utf-8` is accepted. Unit tests also run this rule's negative example, confirming it wrongly accepts both kinds of responses.
  - **Dual-viewport controlled fault injection and retry recovery (`320px` and `1280px`)**: `tests/e2e/rule-explorer.async.spec.ts` injects supplementary-plane illegal-length titles (`"𠮷规则"`, `"😀😀"`) into the index and the `FE-API-001` detail at both `320px` and `1280px` viewports, verifying they are not displayed or retained as valid state, and that display recovers after a real retry receives a valid response;
  - **Default-viewport controlled fault injection and retry recovery (`Desktop Chrome` `1280×720`)**: the same file verifies at the default viewport rejection from display, context retention, and click/keyboard retry recovery for an initial index HTTP 500, a duplicate-ID index, ordinary short titles (`"X"`) in index and `FE-API-001` detail, and `FE-API-001` detail HTTP 500;
  - **Default-viewport controlled fault injection — error classification and rejection only (`Desktop Chrome` `1280×720`)**: the same file verifies at the default viewport the error classification and rejection from display for an `FE-JS-001` detail containing undeclared extra fields (`additionalProperties: false`), illegal JSON, HTTP 204, HTTP 200 response-body stream read interruption, and target-ID-mismatched responses (these 5 cases focus on error classification and rejection and do not extend each to dual-viewport or retry-recovery assertions).
- **Manual review boundary (`manual`)**: static type checking and existing unit/browser tests cannot automatically identify whether an external business API omits specific status codes or cross-field domain semantics; review against the API contract documentation is still needed.
