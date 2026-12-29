## Requirements

1. **Unknown or untrusted input must be annotated as `unknown` and narrowed at runtime before consumption**:
   - Payloads lacking a trusted structure (including `JSON.parse()` results, unverified JSON returned by `fetch`, `window.postMessage` messages, third-party dynamic callback parameters, and caught unknown exceptions) must be received as `unknown`. Stored original text known to be `string | null` may keep its precise type, but must still be validated after parsing;
   - Before reading properties or calling methods, it must be safely narrowed to a concrete domain type through `typeof`, `Array.isArray`, `instanceof`, `in`, a test-covered type predicate (`value is T`), or a structured parser (consistent with `FE-API-001`).
2. **Using explicit `any` or unvalidated assertions in business code to escape type checking is forbidden**:
   - Writing explicit `any` in parameters, variables, return values, or generic arguments (such as `Promise<any>`, `Record<string, any>`, `any[]`) is forbidden;
   - Fooling static checking by "mechanically replacing `: any` with `as TargetType` or `as unknown as TargetType`" is forbidden, because according to TypeScript Everyday Types, type assertions are completely erased after compilation and produce no runtime protection.
3. **Use discriminated unions and `never` exhaustiveness checking to model mutually exclusive states**:
   - For asynchronous loading states (`idle` / `loading` / `ready` / `error`), error classification, or event-message dispatch, a union type with a literal discriminant key (such as `kind` or `status`) should replace multiple independent boolean flags, and a `never` helper function should be used in the `switch` default branch to guarantee new branches are discovered at compile time.

**Separate shape checking from business judgment.** When the network returns `{ kind: "ready", rows: [null] }`, recognizing `kind` and verifying `Array.isArray(rows)` is still not enough. Check item by item that objects are non-null, required fields, and numeric ranges, and distinguish a legitimate empty array from an unparseable response.

## Rationale and typical failure consequences

- **The contagious blindness of `any`**: unlike the safe top type `unknown`, `any` simultaneously turns off bidirectional type checking of both inputs and outputs, and silently spreads to downstream modules along function return values and destructuring assignments, turning field renames, null references, and parameter misordering that could have been exposed at compile time into online `TypeError: Cannot read properties of undefined`.
- **Fragile multi-boolean state bundles**: if state is modeled with `{ isLoading: boolean; error?: string; data?: Rule }`, the type system permits the contradictory combination of `isLoading: true`, `error: '超时'` ("timeout"), and `data: oldRule` simultaneously, and the rendering layer can only guess the state through layers of defensive `if`s; with a discriminated union instead, illegal states are unconstructible at the type level.
- **Pseudo-safe type assertions**: merely changing `const data: any = JSON.parse(raw)` to `const data = JSON.parse(raw) as UserProfile` may escape `no-explicit-any`, but missing external fields will still crash at runtime.

## Positive example

```ts
export type SyncMessage =
  | { readonly kind: 'rule-updated'; readonly ruleId: string; readonly version: number }
  | { readonly kind: 'sync-failed'; readonly retryable: boolean; readonly reason: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseSyncMessage(payload: unknown): SyncMessage | null {
  if (!isRecord(payload) || typeof payload.kind !== 'string') {
    return null;
  }

  if (
    payload.kind === 'rule-updated' &&
    typeof payload.ruleId === 'string' &&
    payload.ruleId.trim().length > 0 &&
    typeof payload.version === 'number' &&
    Number.isInteger(payload.version) &&
    payload.version >= 1
  ) {
    return {
      kind: 'rule-updated',
      ruleId: payload.ruleId,
      version: payload.version
    };
  }

  if (
    payload.kind === 'sync-failed' &&
    typeof payload.retryable === 'boolean' &&
    typeof payload.reason === 'string'
  ) {
    return {
      kind: 'sync-failed',
      retryable: payload.retryable,
      reason: payload.reason
    };
  }

  return null;
}

function assertNever(_unexpected: never): never {
  throw new Error('未处理的同步消息分支');
}

export function describeSyncMessage(message: SyncMessage): string {
  switch (message.kind) {
    case 'rule-updated':
      return `规则 ${message.ruleId} 已更新至 v${message.version}`;
    case 'sync-failed':
      return message.retryable
        ? `同步失败（可重试）：${message.reason}`
        : `同步失败：${message.reason}`;
    default:
      return assertNever(message);
  }
}
```

On success the message gives the updated rule ID and version. 同步失败 means “Sync failed,” and 可重试 means “Retry available.” An unhandled message variant raises an error.

## Negative example

```ts
// Violation 1: explicit any switches off all type checking; field typos and null accesses are completely silent at compile time
export function handleSyncMessageBad(payload: any): string {
  if (payload.kind === 'rule-updated') {
    return `规则 ${payload.ruleId.toUpperCase()} 版本 ${payload.verison}`;
  }
  return payload.reason.trim();
}

// Violation 2: an unvalidated `as` assertion masquerading as a safer `any`; once erased at compile time it crashes on malformed input at runtime just the same
export function parseSyncMessageFakeSafe(raw: string): { kind: 'rule-updated'; ruleId: string } {
  return JSON.parse(raw) as { kind: 'rule-updated'; ruleId: string };
}
```

The message reads “Rule … version …” with the ID and version filled in.

## Exceptions and non-applicability

- If a very few low-level type utilities or declaration adapter layers for untyped third-party libraries truly cannot be expressed with `unknown` due to function-parameter contravariance or conditional-type inference limits, local exemption is allowed in a separately isolated adapter module with explanatory comments, but externally exported types must never expose `any`. The checker is `no-explicit-any: 'error'` covering all TS source, so an exemption must be registered with a reasoned `eslint-disable-next-line @typescript-eslint/no-explicit-any -- <reason and exit condition>`; do not disable it for a whole file.
- Pure JavaScript files have no TypeScript static type checking and need a safety net of runtime defensive validation (`FE-API-001`, `FE-JS-008`) and unit tests.

## Verification and coverage boundaries

First add a third variant to `SyncMessage`; when the branch is omitted, a type error should be reported at `assertNever(message)`. Then add from network input an unknown tag, missing fields, bad items in an array, and a legitimate zero value. The first few should enter the protocol-error branch and retain the diagnostic position, and the last should display normally. A type predicate declaration itself cannot prove the function body is correct.

- **Static checking (`static`)**: `eslint.config.mjs` enables `@typescript-eslint/no-explicit-any: 'error'` (including `as any`), a selector for double assertions (application source only), `@typescript-eslint/ban-ts-comment`, and `@typescript-eslint/switch-exhaustiveness-check` (application source only). Five `@typescript-eslint/no-unsafe-*` rules are enabled as warnings for application source. These checks are continuously verified through positive/negative fixtures under `fixtures/lint/` and the production-path in-memory probe in `scripts/verify-fixtures.mjs`.
- **Type checking (`type`)**: this repository's `tsconfig.app.json`, `tsconfig.node.json`, and `tsconfig.fixtures.json` all enable `strict: true` (including `noImplicitAny` and `useUnknownInCatchVariables`), preventing implicit `any` and unnarrowed `unknown` property access at compile time.
- **Unit tests (`unit`)**: `tests/unit/contracts.test.ts` tests the runtime narrowing parser for external `unknown` payloads with positive and malformed boundary inputs, proving the runtime type guards are truly effective.
- **Manual review boundary (`manual`)**: the rigor of the internal logic of custom type predicates `value is T`, and the state-modeling quality of discriminated unions, still require continuous safeguarding by unit tests and manual review. Warnings from `no-unsafe-*` also need judgment about whether they indicate a real defect.
