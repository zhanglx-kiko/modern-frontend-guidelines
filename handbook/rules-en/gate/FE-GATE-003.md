## Requirements

Record the actual candidate (including uncommitted differences), the working directory, the environment, the command, the exit code, and the artifacts. Check the discovered projects and cases, filters, exclusive markers, skips, retries, and shard summaries. When a must-run task is missing or the expected sample is not hit, the whole item must not be marked as passing.

Review configuration and test differences, tracing back to the consequence the deleted assertion originally protected. Eliminating a failure by loosening assertions, expanding the ignore scope, rewriting the exit code, or swapping the candidate is prohibited. After a fix, re-run the original negative example and the normal control. Re-verify the corresponding scope only when a change or the environment affects the evidence.

## Rationale and typical failure consequences

A command exiting with zero may have run only one project. Turning green after a retry may also mask a real race condition. Testing new source with an old build makes the conclusion unattributable to the version to be delivered.

## Positive example

```text
Candidate contains uncommitted form changes; use this build
Run the Chromium form cases selectively: first run fails, retry succeeds
Conclusion: flakiness detected; keep the first-failure branch; the remaining projects were not run
Re-check: restore the missing rejection assertion, replay the late receipt, then re-run the affected entry points
```

## Negative example

```text
Select only the passing cases and delete the operation-count assertion
Reuse the previous static bundle; the list shows the cases were discovered
Conclusion: full end-to-end and production release pass
```

## Exceptions and non-applicability

Targeted selection is allowed during troubleshooting. If the delivery conditions explicitly require only that subset, the scope must still be stated and other browsers and environments must not be inferred.

## Verification and coverage boundaries

In an isolated copy, introduce a marker that runs only a single case, and compare case discovery, actual execution, and the set that should run. Separately make a key assertion fail and check that the executor, the wrapper command, and the summary layer can all expose the failure.

This repository does not check shard completeness on behalf of external CI; command exit status and coverage declarations need manual reconciliation.
