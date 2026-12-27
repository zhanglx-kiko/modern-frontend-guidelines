## Requirements

This rule is the sole source for the review process (`FE-AGT-001` is responsible only for tiering and disclosure and references this rule). Review is read-only by default; first confirm the baseline, candidate diff, support scope, must-pass conditions, and authorized environment. Independently write expectations from requirements and confirmed contracts, and design from the real entry point one normal control and one counterexample capable of overturning the implementation. Do not use the current function to compute expected values.

Number by root cause, attaching trigger, location, actual, expected, impact, and closing conditions. Distinguish reproduced defects, deviations provable by static inspection, evidence gaps, and suggestions. In particular, check claims about skipped cases, weakened diagnostics, removed assertions, and browsers not run. Fix only after explicit approval, retain the original example, and re-run regression checks on the original diff and affected entry points. A passed item is reopened only when its evidence is invalidated, a related change occurs, or a new counterexample appears.

## Rationale and typical failure consequences

Modifying the candidate directly during review makes it impossible to explain the original behavior afterwards. Seeing a missing screen-reader record and calling screen-reader support failed also misreports an acceptance gap as a product defect.

## Positive example

```text
R1 · Candidate B · List recovery handler
Control: retry is possible when the current query fails. Counterexample: query A then B; after B succeeds, A fails
Measured: B is wrongly overwritten. Expected: B is retained with no stale notice
Closing: bind candidate B and the re-verification environment (state browser/data version), replay both orders and A-B-A, and re-verify together with the detail entry point; after the candidate or environment changes, the original closing conclusion expires. Untested screen reading is listed separately
```

## Negative example

```text
Directly changed the handler during review, weakening the assertion to “列表存在” (the list exists)
Did not run the original case; based on the new build succeeding, claimed all browsers pass
```

## Exceptions and non-applicability

Authorized development self-checks may fix while checking. Conclusions must state the self-check scope; do not write author verification as independent re-review.

## Verification and coverage boundaries

Sample one conclusion and replay it from the original candidate according to the report, confirming the failure cause is consistent. When the environment is lacking, explain what can still be proven statically and list the minimum supplementary-evidence conditions.

Review independence and authorization scope require checking the actual process; tool exit codes alone cannot settle them.
