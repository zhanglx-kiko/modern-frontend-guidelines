## Requirements

**Projects not yet in production maintain only the current baseline (a triggered convention separate from Step-0; for Step-0 see `FE-AGT-002`).** Before enabling, the confirmation process must be followed: confirm with the project owner item by item that the project is not yet formally in production, existing data is disposable, and old versions need not be supported, and record the confirmation conclusion; if any item is unconfirmed or the answer is ambiguous, do not enable it, and observe existing support commitments and gradual evolution (see `FE-ARCH-002`). Mistaken triggering would delete compatibility and migration paths that still need retaining, at high cost; do not enable it on your own based on "it looks like it hasn't launched yet". When the project formally enters production, data must be retained, or new external commitments are added, re-confirm the support and protection scope. Before confirmation, protect the data and do not add compatibility on your own.

- Directly revise current requirements, contracts, models, configuration, initialization definitions, and seeds, allowing breaking adjustments. Update all controlled callers at once. Delete entry points, interfaces, fields, aliases, configuration, protocols and parsing, probing, compatibility branches, dual-read/dual-write, bridges, fallbacks, and runtime structure-filling logic kept only for old versions.
- Delete cross-version upgrade, migration, backfill, supplementary-entry, takeover, conversion, old-data correction, and old-structure restoration scripts, parameters, commands, dependencies, and entry points. Synchronously clean up all ends, the database, SDKs, generated code, examples, tests, fixtures, mock data, templates, deployment, CI, quality checks, packaging, and deliverables. Delete old samples and cross-version special acceptance; do not retain old implementations through renaming, comments, empty shells, deprecation markers, switches, or archiving.
- Formal documentation writes only the current design, contracts, operations, and acceptance. Clean up old architecture, migration routes, version comparisons, old-version compatibility matrices, old commands and format descriptions, and their directories and references. No incompatibility statement or deletion list is needed, and subsequent tasks must not require restoration. Retain auditing, operation records, idempotency, permissions, transactions, key rotation, retries, compensation, and same-version recovery needed by current business; strictly do not weaken functionality, security, or assertions.
- Check source code, call chains, and actual artifacts, and verify by impact: clean first install, current seeds, same-version interruption recovery, duplicate protection, illegal-input rejection, and business terminal state; there is no need to verify old-version upgrades or imports. Clearing databases, deleting volumes, deleting external materials, rewriting Git history, and actual rebuilding require separate authorization. First check the target, ownership, users, and impact; on encountering real data, shared resources, or unclear ownership, stop the corresponding operation. Installers must not clear data by default.

Judge the frontend by business version. For example, when retiring a form field not yet in production, check the form, requests, generated client, mock data, and final build bundle. Browser support scope, accessibility requirements, and offline data still in use must be checked separately.

## Rationale and typical failure consequences

Keeping compatibility branches, dual-read/dual-write, and migration scripts for old versions that do not exist during the pre-production stage makes every later change carry double paths, multiplying the review and test surface; conversely, treating data as disposable without confirmation, when the project actually has real data or external commitments, deletes migration and recovery paths that cannot be recovered. Both errors come from treating a trigger condition as a default premise.

## Positive example

```markdown
### Pre-production baseline confirmation record

- **Not yet formally in production**: the owner confirms no production users or external commitments.
- **Existing data is disposable**: the owner confirms current data is seed and demo data that can be rebuilt.
- **Old versions need not be supported**: the owner confirms no old-version clients are in use.
- **Conclusion**: enable current-baseline-only maintenance; when retiring a field, update the form, requests, generated client, mock data, and build bundle together, and delete the old field parsing and compatibility branches.
```

## Negative example

```markdown
### Violation: enabling without confirmation

- Seeing no release tag in the repository, judging "it probably hasn't launched yet" and directly deleting old-interface compatibility branches and migration scripts.
- Not recording the three confirmation conclusions, and clearing and rebuilding the database without separate authorization or checking data ownership.
```

The negative example treats a guess as confirmation: once real data or external commitments exist, the deleted compatibility and recovery paths become an incident.

## Exceptions and non-applicability

- Maintaining only the current baseline for a project not yet in production is a triggered convention, not a default exception: before enabling, confirm item by item that the project is not yet formally in production, existing data is disposable, and old versions need not be supported, and record the conclusion; if any item is unconfirmed or the answer is ambiguous, do not enable it, and handle it under existing support commitments and gradual evolution.
- Retain historical data, auditing, operation records, idempotency, permissions, transactions, key rotation, retries, compensation, and fault recovery needed by current business; enabling this rule does not weaken them.

## Verification and coverage boundaries

- **Manual review only (`manual-only`)**: check the confirmation record for the three enabling grounds, old-code residue in the deliverables, and data-operation authorization; verify by impact a clean first install, current seeds, same-version interruption recovery, duplicate-execution protection, illegal-input rejection, and the real business terminal state; there is no need to verify old-version upgrades or old-data imports.
