## Requirements

1. **Checker mappings must be driven by a single source of truth (SSoT)**:
   - The checking method corresponding to each rule (`static` / `type` / `unit` / `browser` / `manual`), the tool name, the rule key, the configuration-file reference (`configRef`), key options, severity level, and target path scope (`targetScopes` / `targetPaths`) must all be registered in the authoritative rule metadata;
   - The gate coverage matrix (such as `generated/gate-matrix.md`), the machine-readable rule dictionary (`generated/rules.json`), and the static mapping manifest read by the fixture verification script must all be deterministically derived from that single source of truth; **manually maintaining a second, mutually disconnected mapping table is strictly prohibited**.
2. **Label coverage honestly; never equate "a tool configuration exists" with "the whole rule is fully covered"**:
   - Keep the three coverage tiers distinct:
     - `full-for-scoped-condition`: used only when an automated checker can completely cover the rule within the static or formalized conditions the rule delimits;
     - `partial`: must be used when a tool or test covers only part of the syntax/paths and the remaining runtime, business-semantics, or human-judgment boundaries cannot be automatically determined;
     - `manual-only`: used when the rule currently relies entirely on manual review or evidence verification, and **declaring automated `checkers` at the same time under `manual-only` is strictly prohibited**.
   - In `coverageSummary` and in the body's "Verification and coverage boundaries", state plainly what the tool **can catch** and what it **cannot catch**.
3. **Rules without full coverage must be paired with executable manual review points**:
   - Any rule where `coverage !== 'full-for-scoped-condition'` or `methods` includes `manual` must declare specific, checkable `manualReviewPoints`, clearly telling code reviewers which links the automated tools have missed.
4. **Never mix published rules with a tool's baseline hygiene rules**:
   - Generic baseline checks incidentally enabled in a tool preset (such as syntax-hygiene rules) must not be counted toward the published rules' automated coverage, inflating the numbers.

## Rationale and typical failure consequences

- **Dual mapping tables drifting**: if the README, CI documentation, rule dictionary, and verification scripts each hand-write a rule mapping table, a collapse of trust soon appears: "the documentation says ESLint already forcibly intercepts this, but in fact the configuration file was renamed or deleted and nobody noticed";
- **Exaggerating automated coverage**: for example, `no-unsafe-finally` cannot statically identify exceptions thrown at runtime by a cleanup function, `@typescript-eslint/no-floating-promises` cannot judge whether an empty `.catch(() => {})` truly recovers a business exception, and DOM attribute checks cannot substitute for real screen-reader testing. If "a rule is enabled in the configuration" is marketed as "100% automatic coverage, no manual review needed", high-risk logic defects will be let straight through to the production environment.

## Positive example

```yaml
# Example of an honest coverage declaration from the rules' single source of truth (handbook/rules/<domain>/<ID>.md)
# coverageSummary below is kept verbatim from the Chinese original; it says typescript-eslint statically catches
# unhandled floating Promises (including void cases) but cannot tell whether an empty catch in a business
# callback is justified or whether an async error gives the user a recoverable path, so coverage is honestly
# marked partial with manual review points; listing only two files in targetPaths is a path-limited example
# registration, the real scope follows targetScopes, and that limitation must be stated in coverageSummary so
# readers do not assume all of app-ts is covered.
verification:
  methods:
    - static
    - unit
    - manual
  coverage: partial
  coverageSummary: 'typescript-eslint 静态拦截未处理的浮动 Promise（含 void 场景），但无法判断业务回调中的空 catch 是否合理或异步错误是否已向用户提供可恢复反馈，因此如实标为 partial 并配套人工评审点。targetPaths 仅列两个文件是路径受限的示例登记，实际作用域以 targetScopes 为准，路径受限本身须在 coverageSummary 中交代，不得让读者误以为已覆盖全部 app-ts。'
  checkers:
    - tool: typescript-eslint
      ruleKey: '@typescript-eslint/no-floating-promises'
      configRef: eslint.config.mjs
      optionsSummary: "'error' (including void cases; ignoreVoid/ignoreIIFE at their full effective-config values)"
      severity: error
      requireTypeInfo: true
      targetScopes:
        - app-ts
        - unit-test-ts
      targetPaths:
        - examples/rule-explorer/src/controller.ts
        - tests/unit/contracts.test.ts
  fixtures:
    - fixtures/lint/compliant/fe-ts-001-handled-promises.ts
    - fixtures/lint/violations/fe-ts-001-floating-promises.ts
  tests:
    - scripts/verify-fixtures.mjs
  manualReviewPoints:
    - 'Confirm the catch branch really records the error and gives the UI a recovery state, without masking the exception behind an empty .catch(() => {})'
```

```ts
// Derived artifacts and validation scripts consume the single source of truth directly; never build a parallel mapping table
export interface DerivedCheckerMapping {
  readonly ruleId: string;
  readonly tool: string;
  readonly ruleKey: string;
  readonly configRef: string;
  readonly optionsSummary?: string;
  readonly severity: string;
  readonly requireTypeInfo?: boolean;
  readonly targetScopes: readonly string[];
  readonly targetPaths?: readonly string[];
  readonly fixtures: readonly string[];
  readonly coverage: 'full-for-scoped-condition' | 'partial' | 'manual-only';
}

// Preserve every key field when deriving; never drop configRef/optionsSummary/severity/targetScopes/fixtures and leave downstream code to guess —
// without optionsSummary, downstream code cannot know the required options or line up with FE-GATE-002's options probe
export function extractCheckerMappings(
  rules: readonly {
    id: string;
    verification: {
      coverage: 'full-for-scoped-condition' | 'partial' | 'manual-only';
      fixtures: readonly string[];
      checkers: readonly {
        tool: string;
        ruleKey: string;
        configRef: string;
        optionsSummary?: string;
        severity: string;
        requireTypeInfo?: boolean;
        targetScopes: readonly string[];
        targetPaths?: readonly string[];
      }[];
    };
  }[]
): DerivedCheckerMapping[] {
  return rules.flatMap((rule) =>
    rule.verification.checkers.map((chk) => ({
      ruleId: rule.id,
      tool: chk.tool,
      ruleKey: chk.ruleKey,
      configRef: chk.configRef,
      optionsSummary: chk.optionsSummary,
      severity: chk.severity,
      requireTypeInfo: chk.requireTypeInfo,
      targetScopes: chk.targetScopes,
      targetPaths: chk.targetPaths,
      fixtures: rule.verification.fixtures,
      coverage: rule.verification.coverage
    }))
  );
}
```

## Negative example

```ts
// Violation 1: hand-maintaining a second hard-coded mapping table in a script, detached from the single source of truth and prone to drift from handbook/
const HARDCODED_GATE_RULES = [
  {
    id: 'FE-API-001',
    tool: 'ESLint',
    ruleKey: 'no-undef',
    coverage: 'full-for-scoped-condition'
  },
  {
    id: 'FE-A11Y-002',
    tool: 'Playwright',
    ruleKey: 'aria-live-attr',
    coverage: 'full-for-scoped-condition'
  }
];
```

```markdown
<!-- Violation 2: exaggerating the existence of a local configuration into 100% automated coverage of the whole rule, omitting the manual-review boundary -->

| Rule        | Checker               | Coverage                                     | Manual review |
| :---------- | :-------------------- | :------------------------------------------- | :------------ |
| FE-TS-001   | ESLint enabled        | 100% fully automated                         | None needed   |
| FE-A11Y-002 | Checked role="status" | Passed all WCAG 2.2 screen-reader acceptance | None needed   |
```

The negative example above both hand-writes a parallel table detached from the single source of truth and exaggerates local syntax or DOM attribute checks into complete business and screen-reader coverage, creating a dangerous automation blind spot.

## Exceptions and non-applicability

- This rule's requirements that checker mappings be driven by a single source of truth and that coverage be labeled honestly have **no exception**.
- A rule for which a static checker has not yet been built may declare `manual-only`, or `partial` when only unit/browser tests cover part of the scenarios; the point is to match the facts, not to chase a false "100% static checking".

## Verification and coverage boundaries

- **Unit tests and source validation (`unit`)**: `tests/unit/handbook-validation.test.ts` and `scripts/lib/rule-validator.mjs` enforce that the `static` method must be bound to non-empty `checkers` and `fixtures`, that `manual-only` is prohibited from declaring `checkers`, and that rules without full coverage must provide `manualReviewPoints`, and they verify zero drift in the derived matrix and dictionary.
- **Manual review boundary (`manual`)**: automated structural validation cannot judge whether a rule has mislabeled a static tool that should be `partial` as `full-for-scoped-condition`; this semantic accuracy must be controlled through code review.
- **This rule's own coverage statement**: this rule and `FE-GATE-002` being marked `partial` with empty `checkers` is compliant — their automated evidence comes from unit tests (structural validation and negative-tampering regression) rather than static checkers, so `methods` accordingly does not include `static`; `partial` means manual-review work still remains, not that a mapping is missing.
