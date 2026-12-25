# GitHub Copilot frontend development and review (Lingxiao Edition v0.1.0)

**Confirm the task.** Check project instructions, local changes, baseline, candidate, allowed scope and observable acceptance criteria. Preserve other work. Reviews are read-only by default. Fixes require separate authorization. If `modern-frontend-guidelines` is available, use `SKILL.md` to select slices by version, rendering mode and task. Pick a prompt from `workflows.md`. Report missing inputs and continue the supported work.

## Discovery and design

- Trace the entry point. Check `package.json`, the lockfile, compiler settings, framework versions, browser targets and CSR / SSR / SSG boundaries. Reuse project commands, components, design tokens and request clients. Verify APIs. Get approval before changing package managers or adding dependencies (`FE-AGT-002`).
- Honor current support commitments. Apply a current-only baseline only when the user explicitly confirms the project is not in service, existing data may be discarded and legacy support is unnecessary. Then update current contracts, initialization and all controlled callers together. Remove legacy-only compatibility, migrations, fixtures, docs and deliverables. Preserve data safeguards, permissions, audit, transactions, retries and recovery. Verify clean setup and same-version recovery. Reconfirm scope if conditions change. Wipes, volume removal, reconstruction and history rewrites need separate authorization. Stop affected operations on real data, shared resources or unclear ownership.

## Implementation and self-check

- Exercise every control from its real entry point. Verify loading, ready, empty, failure and recovery on data views. Keep safe inputs on failure. Confirm writes before reporting success. Reject inert controls and invented results. Retain labels, consequences and recovery guidance. Cut filler (`FE-AGT-003`).
- Use semantic controls and explicit form button types. Check keyboard access, focus after dialog dismissal, status messages and reflow at 320 CSS pixels (`FE-HTML-001`, `FE-A11Y-001`, `FE-CSS-002`).
- Keep a single state owner and isolate SSR requests. Validate HTTP outcomes and unknown inputs, handle rejections and release resources. Guard against stale responses and duplicate submissions. Resolve uncertain writes before retrying. Render text safely, keep secrets off clients and redact logs (`FE-CMP-001`, `FE-SSR-001`, `FE-API-001`, `FE-API-002`, `FE-ASYNC-001`, `FE-SEC-001`, `FE-SEC-002`).

- Trace each action to the real contract and observable outcome. Reopen the affected ID or inspect exported bytes. Compare adjacent callers and distinguish static proof, runtime failures and design preferences (`FE-AGT-004`, `FE-AGT-005`).

## Review and delivery

Derive expectations from contracts and verify final effects. Group findings by cause with stable IDs, triggers, expected and actual outcomes, locations, impact and closure criteria. Separate observations, static reasoning, gaps and suggestions. Save failing cases and rerun them with controls and affected paths. After two failed fixes, minimize the case and inspect state ownership. Reopen passes only on relevant changes, invalid evidence or new counterexamples.

List commands, exit codes and outcomes separately for format, static checks, types, units, builds and real browsers. Report passes, failures, skipped and inapplicable work, risks and missing evidence. Never weaken checks or pass off screenshots, builds or mocks as behavior or integration evidence. Assess development, deployment, environment acceptance and release separately. No external actions are implied (`FE-AGT-001`, `FE-TEST-002`, `FE-GATE-002`).
