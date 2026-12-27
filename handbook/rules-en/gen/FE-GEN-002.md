## Requirements

1. **Semantic naming**:
   - Identifiers should directly reflect the business concept, behavioral intent, and necessary units of measure: boolean variables and predicates prefer affirmative expressions such as `is*`, `has*`, `can*`, and `should*` (avoid double negation such as `!isNotDisabled`); function names use verb phrases to express the main action; variables and constants carrying time, size, or quantity units carry a unit suffix (such as `timeoutMs`, `maxPayloadBytes`).
   - Avoid obscure abbreviations or information-free placeholder names (such as `info2`, `flag`, `tempObj`, `handleClick2`) outside local micro-scopes.
2. **Name magic values**:
   - Extract raw numeric and string literals that carry business rules, protocol constraints, debounce/timeout thresholds, or cross-location reuse into named constants (defined centrally at the top of the module or in a domain constants module), so that the modification point is unique and the intent self-evident.
3. **Control branch nesting and function responsibility**:
   - For up-front validation, permission checks, and fallback cases, prefer **guard clauses (early return / `continue`)**, keeping the core main flow at a low indentation level; when a single branch mixes multiple unrelated responsibilities, extract a named pure helper function.
4. **Comments explain intent, invariants, and boundaries rather than restating code**:
   - Prefer achieving self-explanation through clear naming and structure; when code contains non-obvious platform differences, concurrency-timing invariants, security boundaries, performance trade-offs, or deliberately retained compatibility behavior, use a short comment to explain **why**, plus the **assumptions and limits**.
   - When refactoring logic, stale comments must be updated or deleted along with it; retaining comments that contradict the implementation is strictly prohibited.

**Distinguish display values from protocol units.** The same written "5 MB" may mean 5,000,000 bytes in the product or 5 × 1024² bytes. First check the server limit, then unify the constant, the prompt, and the boundary samples.

## Rationale and typical failure consequences

Front-end code often faces many contributors, cross-device debugging, and AI agents searching and editing at the same time. Obscure naming, magic numbers scattered everywhere, and multi-layer pyramid nesting significantly raise comprehension and change risk:

- **Magic-value drift**: the same `15000` timeout threshold or `'pending_review'` status literal is copy-pasted into 5 files, and missing one place when requirements change causes silent behavioral inconsistency;
- **Conditional branches out of control**: 4–5 layers of nested `if / else` accompanied by intermediate variables being repeatedly rewritten make it hard for both reviewers and AI to confirm whether all paths cover the cleanup and return-value boundaries;
- **Noisy comments and distorted comments**: restating comments such as `// increment count by 1` add no information, while a comment left outdated after a requirement change directly misleads later maintainers into making wrong changes.

## Positive example

```ts
const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(['application/pdf', 'image/png', 'image/jpeg']);

export interface UploadCandidate {
  readonly fileName: string;
  readonly mimeType: string;
  readonly sizeBytes: number;
  readonly isVirusScanPending: boolean;
}

export type ValidationOutcome =
  { readonly ok: true } | { readonly ok: false; readonly reason: string };

export function validateAttachmentCandidate(candidate: UploadCandidate | null): ValidationOutcome {
  if (candidate === null) {
    return { ok: false, reason: '请先选择待上传文件' }; // reason kept verbatim: "Please select a file to upload first"
  }

  if (candidate.isVirusScanPending) {
    return { ok: false, reason: '文件安全扫描尚未完成，请稍后提交' }; // kept verbatim: "The file security scan has not finished yet; please submit later"
  }

  // A MIME allowlist check alone is no substitute for server-side magic-number validation; here it only gives fast feedback before submit
  if (!ALLOWED_MIME_TYPES.has(candidate.mimeType)) {
    return { ok: false, reason: `不支持的文件类型：${candidate.mimeType}` }; // kept verbatim: "Unsupported file type: …"
  }

  if (
    !Number.isSafeInteger(candidate.sizeBytes) ||
    candidate.sizeBytes <= 0 ||
    candidate.sizeBytes > MAX_ATTACHMENT_BYTES
  ) {
    return { ok: false, reason: '文件大小须大于 0 且不超过 5 MiB' }; // kept verbatim: "File size must be greater than 0 and at most 5 MiB"
  }

  return { ok: true };
}
```

## Negative example

```ts
// Violation 1: vague parameter, field, and return-value names; the nesting pyramid makes boundaries hard to trace
// Violation 2: the magic byte count 5242880 and type strings are scattered through the branches
// Violation 3: useless comments that restate the syntax do not help anyone understand the business boundaries
export function check(d: { n?: string; t?: string; s?: number; f?: boolean } | null): boolean {
  // If d exists
  if (d) {
    // If f is not true
    if (!d.f) {
      if (d.t === 'application/pdf' || d.t === 'image/png' || d.t === 'image/jpeg') {
        if (d.s && d.s > 0) {
          if (d.s <= 5242880) {
            return true;
          } else {
            return false;
          }
        }
      }
    }
  }
  return false;
}
```

## Exceptions and non-applicability

- This rule is a recommended-level rule; extracting natural arithmetic bases such as `0`, `1`, and `100` into counterproductive constants of the `const ONE = 1` kind is not encouraged.
- Domain-common single-letter variables in algorithm implementations (such as matrix rows/columns `i`/`j`, two-dimensional coordinates `x`/`y`, and the Bézier curve parameter `t`) and field names strictly aligned with back-end/third-party protocols do not need to be forcibly renamed.
- A public API of an externally released library may be supplemented with concise JSDoc explaining the contract and error-throwing conditions; a highly self-evident short internal function does not need a formal comment template forced onto it.

## Verification and coverage boundaries

- **Manual review only (`manual-only`)**: although static complexity metrics (such as cyclomatic complexity and maximum nesting depth) can serve as local auxiliary hints, they cannot measure whether an identifier fits the real business semantics, whether a constant name is accurate, or whether a comment is outdated.
- **Review focus**: in PR review and refactoring acceptance, focus on checking new public API naming, convergence of unit-bearing constants, early-return clarity, and the consistency of boundary comments with the current code.
