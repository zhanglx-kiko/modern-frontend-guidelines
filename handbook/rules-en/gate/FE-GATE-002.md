## Requirements

1. **Verify with paired positive/negative fixtures that rules take effect precisely**:
   - Every formal rule brought into the automated static gate must keep paired **compliant positive-example** and **violating negative-example** fixtures in sync with the rule:
     - The compliant positive example must pass verification with **zero diagnostics** (it must not merely "appear to have zero diagnostics" because its path is ignored);
     - The violating negative example must **precisely hit** the target rule key, the expected severity level, and the expected hit count/line numbers, and must not be accompanied by parse errors or other unexpected diagnostics.
2. **Verify the final effective configuration and probe behavior on production paths**:
   - Merely proving that the fixture directory can report errors is far from enough; verification that the gate is not faked must check the default production configuration's final effective configuration on real application source, script, test, and style paths (for example through ESLint `calculateConfigForFile` / the Stylelint effective configuration and in-memory probes), confirming that the target rule has not been downgraded by a later configuration block to `warn`/`off`, that required options (such as `ignoreVoid: false`) have not been overridden, that the type service is actually enabled, and that production paths have not been mistakenly excluded by `ignores`.
3. **Strictly propagate real non-zero exit codes**:
   - Any local verification script, subprocess validator, or CI quality-gate step, upon detecting rule drift, configuration corruption, test failure, or format non-conformance, must really fail and exit with a non-zero status code (such as `process.exitCode = 1`);
   - **Using `|| true`, setting `continue-on-error: true` on a blocking task, an empty `catch {}`, or discarding a subprocess's non-zero exit code to manufacture a false green is strictly prohibited**.
4. **Prohibit buying a pass by weakening the gate**:
   - When the gate reports an error, the root cause in the source or configuration must be located and fixed; **turning a rule off, downgrading `error` to `warn`, expanding `ignores` to ignore real source directories, or weakening verification assertions to make the pipeline "turn green" is strictly prohibited**.

**Prevent a false green after the checked object is deleted.** When retiring a category of deliverable, revoke only the corresponding check. Use a still-supported template as the control and then make it missing, blank, referencing an unknown identifier, and ignored by version control, one at a time. In each case the formal command should explicitly report the corresponding reason.

## Rationale and typical failure consequences

A false quality gate that "has failed but shows a green light" is more destructive than having no gate, because it gives the team and reviewers a false sense of security:

- A wrongly written `files` pattern in Flat Config or an overly broad `ignores` (such as mistakenly ignoring `examples/**` or `src/**`) makes `npm run lint` exit with zero errors in 0.2 seconds, when in fact not a single line of production code was checked;
- A later-mounted third-party recommended configuration silently changes a rule originally strictly set to `error` back to `warn`, or restores a key option to a lax default, causing violating code to merge into the trunk with no obstruction at all;
- Casually writing `|| true` at the end of a CI command, or a script internally `catch`ing an exception but forgetting to set `process.exitCode = 1`, makes all checks nominal only.

## Positive example

```js
// Positive example: verify the effective config on production paths + assert exact diagnostics for positive/negative fixtures + always return a real non-zero exit code on error
// Layout in this example: the everyday lint config excludes fixtures/lint/violations/**, and the dedicated check uses the
// includeViolations variant of the same config (createEslintConfig exported by this repository's eslint.config.mjs) for violation fixtures;
// projects not using this layout may lint violation fixtures with the everyday config directly and drop the "everyday config must ignore" part below.
// This example shows only the ESLint probe slice for one production path: in practice repeat the effective-config probe on representative
// source/script/test/style paths, and verify type-service enablement and the Stylelint effective config separately — one path is not full coverage.
import { ESLint } from 'eslint';
import { isDeepStrictEqual } from 'node:util';
import { createEslintConfig } from './eslint.config.mjs';

export async function runAntiFalsificationGate(
  targetProdFile,
  compliantFixtureFile,
  violationFixtureFile,
  expected
) {
  // `expected` comes from the fixture registry: { ruleId, severity, count, lines, requiredOptions }; never assert only that the hit count is greater than zero.
  // severity must be registered as the number 2 (messages.severity is numeric; registering 'error' always fails the exact comparison),
  // and requiredOptions must be registered in the effective config's full form (including defaults the tool normalizes in); a partial registration false-alarms.
  const prodEslint = new ESLint({
    overrideConfigFile: true,
    overrideConfig: createEslintConfig()
  });
  const fixtureEslint = new ESLint({
    overrideConfigFile: true,
    overrideConfig: createEslintConfig({ includeViolations: true })
  });
  const failures = [];
  if (expected.count !== expected.lines.length) {
    failures.push(
      `Registry inconsistency: count ${expected.count} != lines.length ${expected.lines.length}`
    );
  }

  // 1. Verify production paths are not ignored and the target rule's final effective severity is still error (2)
  if (await prodEslint.isPathIgnored(targetProdFile)) {
    failures.push(`Production path unexpectedly ignored: ${targetProdFile}`);
  } else {
    const config = await prodEslint.calculateConfigForFile(targetProdFile);
    const ruleEntry = config?.rules?.[expected.ruleId];
    const severity = Array.isArray(ruleEntry) ? ruleEntry[0] : ruleEntry;
    if (severity !== 2 && severity !== 'error') {
      failures.push(
        `Expected ${expected.ruleId} to be error on ${targetProdFile}, got ${String(severity)}`
      );
    }
    // Required-options probe: options in the effective config must exactly equal the registered values, not overridden by a later config block
    const effectiveOptions = Array.isArray(ruleEntry) ? ruleEntry.slice(1) : [];
    if (!isDeepStrictEqual(effectiveOptions, expected.requiredOptions)) {
      failures.push(
        `Expected ${expected.ruleId} options ${JSON.stringify(expected.requiredOptions)} on ${targetProdFile}, got ${JSON.stringify(effectiveOptions)}`
      );
    }
  }

  // 2. Compliant positive fixtures must produce zero diagnostics, and must not merely look like zero because they were ignored (checked with the everyday config)
  if (await prodEslint.isPathIgnored(compliantFixtureFile)) {
    failures.push(`Compliant fixture unexpectedly ignored: ${compliantFixtureFile}`);
  } else {
    const okResults = await prodEslint.lintFiles([compliantFixtureFile]);
    const okMessages = okResults.flatMap((r) => r.messages);
    if (okMessages.length !== 0) {
      failures.push(
        `Compliant fixture must have zero diagnostics, got ${JSON.stringify(okMessages)}`
      );
    }
  }

  // 3. Two-part assertion on violation-fixture placement: the everyday config must ignore it (so everyday lint stays clean),
  //    and the dedicated fixture config must not. Linting a violation fixture with the everyday config always reports ignored —
  //    that is not a broken gate, it is the wrong config.
  if (!(await prodEslint.isPathIgnored(violationFixtureFile))) {
    failures.push(
      `Violation fixture not excluded from everyday lint config: ${violationFixtureFile}`
    );
  }
  // 4. Exact assertions for negative fixtures (dedicated config): rule key, severity, hit count, and line numbers all equal, with no parse errors or unexpected diagnostics.
  //    If the fixture is still excluded by ignores under the dedicated config, lintFiles returns an empty result or an ignored marker; that must fail, not pass.
  if (await fixtureEslint.isPathIgnored(violationFixtureFile)) {
    failures.push(
      `Violation fixture unexpectedly ignored by fixture config: ${violationFixtureFile}`
    );
  } else {
    const results = await fixtureEslint.lintFiles([violationFixtureFile]);
    const messages = results.flatMap((r) => r.messages);
    const actual = messages.map((m) => ({ ruleId: m.ruleId, severity: m.severity, line: m.line }));
    const wanted = expected.lines.map((line) => ({
      ruleId: expected.ruleId,
      severity: expected.severity,
      line
    }));
    if (actual.length !== expected.count || JSON.stringify(actual) !== JSON.stringify(wanted)) {
      failures.push(
        `Violation fixture diagnostic mismatch on ${violationFixtureFile}: expected ${JSON.stringify(wanted)}, got ${JSON.stringify(actual)}`
      );
    }
  }

  if (failures.length > 0) {
    for (const item of failures) console.error(item);
    process.exitCode = 1;
  }
}
```

## Negative example

```json
{
  "scripts": {
    "lint": "eslint . || true",
    "verify": "npm run lint && echo 'All quality gates passed!'"
  }
}
```

```js
// Violation: adding production source directories to ignores or downgrading a mandatory rule to warn to get a green CI
export default [
  {
    ignores: ['dist/**', 'examples/**', 'src/**']
  },
  {
    rules: {
      'no-unsafe-finally': 'warn',
      '@typescript-eslint/no-floating-promises': 'off'
    }
  }
];
```

The negative example above swallows the non-zero exit code through `|| true`, adds real business source to the ignore list, and downgrades or turns off mandatory checks, manufacturing a false-green gate that has completely lost its protective capability.

## Exceptions and non-applicability

- This rule's requirements on keeping the gate honest, prohibiting downgrade bypasses, and preserving real non-zero exit codes have **no exception**.
- The `fixtures/lint/violations/**` directory, which stores deliberately violating code for teaching and testing, may be excluded from everyday development `lint` so as not to block normal development, provided that an independent dedicated script brought into the main gate (such as `npm run verify:fixtures`) checks it and asserts the precise expected diagnostics.

## Verification and coverage boundaries

The same valid copy first passes; then change only one generated file and confirm that the read-only check exits non-zero, reports the target path, and does not quietly rewrite the file. After restoring that copy, it passes again.

- **Unit tests and negative-tampering subprocess regression (`unit`)**: `tests/unit/handbook-validation.test.ts` copies the repository to a temporary directory and actively injects tampering cases such as downgrading to `warn`, tampering with options, expanding `ignores`, and extra unexpected diagnostics, then executes `scripts/verify-fixtures.mjs` in an independent subprocess and asserts that it must fail with a non-zero exit code; at the same time, `scripts/verify-fixtures.mjs` covers all static rules registered in this repository.
- **Manual review boundary (`manual`)**: remote CI workflow files such as GitHub Actions have not yet actually been triggered and run in the local offline environment; whether their steps secretly contain `continue-on-error: true` or `|| true`, or omit key gate commands, still needs to be checked against code review and the actual remote execution logs.
