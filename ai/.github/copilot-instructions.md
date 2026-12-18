# GitHub Copilot Custom Instructions (Modern Frontend Guidelines · Lingxiao Edition v0.1.0)

Copy this file to `.github/copilot-instructions.md` in downstream frontend repositories.

## Repository Inspection First (`FE-AGT-002`)

- Check `package.json`, lockfile, `tsconfig*.json`, and framework configs before proposing edits. Respect the repository's existing package manager, framework version, design tokens, and component library (`FE-ENG-001`, `FE-CSS-003`, `FE-ARCH-001`).

## Core Coding Requirements

- **JavaScript & TypeScript**:
  - Protect valid `0`, `false`, and `""` with `??` rather than `||` (`FE-GEN-001`).
  - Use `===` / `!==` (exclude `document.all` and limit `==` to intentional `x == null` checks; ESLint `eqeqeq: smart` permits `null`, `typeof`, and same-type literals); never use `return`/`throw`/`break`/`continue` to alter completion inside `finally`; never write empty `catch {}` blocks (`FE-JS-001`, `FE-JS-002`).
  - Handle every Promise explicitly (`@typescript-eslint/no-floating-promises` with `ignoreVoid: false`, `FE-TS-001`).
  - Model external inputs as `unknown` and narrow with runtime validators and discriminated unions; avoid explicit `any` and unchecked `as` casts (`FE-TS-002`, `FE-API-001`).
- **HTML, CSS & Accessibility**:
  - Explicitly set `<button type="button|submit|reset">` inside forms (`FE-HTML-001`); use native interactive elements rather than clickable `<div>`/`<span>` (`FE-HTML-002`).
  - Avoid duplicate declarations (except consecutive fallback values) and same-block shorthand overrides (`FE-CSS-001`, `FE-CSS-002`); ensure fluid reflow at `320px` width without horizontal page scrolling.
  - Keep keyboard operability, `:focus-visible`, safe focus restoration when interactive controls disappear, `role="status"` / `role="alert"` announcements, and `prefers-reduced-motion` (`FE-A11Y-001..003`).
- **Components, Frameworks & SSR**:
  - Keep single authoritative state and pure derived values (`FE-CMP-001`).
  - Follow React Hooks rules & Effect cleanup (`FE-REACT-001..003`), Vue pure `computed` & `onWatcherCleanup` (`FE-VUE-001..002`), Angular Signals & `DestroyRef` (`FE-ANG-001..002`), and Svelte 5 `$state`/`$derived`/`$effect` cleanup (`FE-SVELTE-001..002`).
  - Keep SSR rendering deterministic and strictly isolate per-request server state (`FE-SSR-001..004`).
- **Async, UX & Security**:
  - Guard against stale async overwrites with request sequence tokens and `AbortController` (`FE-ASYNC-001`), prevent duplicate mutating submissions (`FE-API-002`), cover loading/empty/error/retry states (`FE-UX-001`, `FE-UX-002`), and release timers/listeners on teardown (`FE-PERF-003`).
  - Never inject unsanitized HTML (`innerHTML`, `dangerouslySetInnerHTML`, `v-html`, `{@html}`) or leak private secrets into client bundles (`FE-SEC-001`, `FE-SEC-002`).

## Verification & Honesty (`FE-AGT-001`, `FE-AGT-003`)

- Do not disable lint rules, weaken assertions, or mask errors to make checks pass.
- Report lint, typecheck, unit, build, and browser verification separately, and explicitly state unverified items.

## Support scope and acceptance

- Apply a **current-only baseline** only if the user explicitly confirms all three conditions. The project is not in service, existing data may be discarded, and no old version needs support. Otherwise honor existing obligations. Reconfirm scope and data protection at launch, when data must be retained or a new external commitment arises. Protect the data and avoid adding compatibility on your own in the meantime.
- In that scope, make breaking changes directly in current contracts, schemas, settings and initialization seeds. Update all controlled callers together. Remove legacy APIs, names, readers, detection, dual paths, fallbacks, bridges, runtime schema patching and cross-version upgrade, conversion, repair and backfill tooling. Remove their dependencies, fixtures, upgrade checks and packaging entries across clients, services, databases, SDKs, generated files, examples, CI and deployment. No switches, stubs, renamed or archived implementations. Document only current behavior and procedures. Drop obsolete comparisons, commands, migration paths and references without a removal log. Do not revive them in later tasks.
- Preserve current functionality, permissions, audit trails, idempotency, transactions, key rotation, retries, compensation, recovery and assertions. Check source, callers and shipped artifacts against clean setup, seeds, interrupted same-version recovery, repeats, invalid input and final state. Legacy import and upgrade tests are out of scope. Rebuilds, wipes, deleting volumes or external material and rewriting Git history require separate permission. Check ownership, users and impact first. Stop the affected operation for real data, shared resources or unclear ownership. Installers must never erase data by default.
- Agree on goals, supported scope, exclusions, baseline, candidate and stage criteria before work. Explain any change, impact and retest scope. Identify authoritative data, decision owners, invariants, valid transitions, transaction and recovery boundaries. Exercise real entry points and isolated real dependencies as relevant. Prove that races and faults occurred. Check valid and invalid input, denial, duplicates, reordering, timeout, interruption, partial success and recovery against independent expectations, persisted effects, files, receipts and audit records. Never derive expected values from the subject or rely solely on success responses, logs, empty queues, builds or test counts.
- Reviews are read-only by default. Consolidate initial findings by cause with stable IDs, requirement, trigger, expected and actual outcomes, impact, evidence, fix and closure criteria. Separate reproduced and statically proven defects, mandatory deviations, faulty test models, existing debt, unverified behavior, missing prerequisites and suggestions. Report no findings plainly. Retain failing cases and rerun them with controls and affected paths. After two failed returns, compare both fixes, minimize the case and examine ownership and duplicate decisions. Check missed state combinations together. Avoid patch stacking, line-count splits and weaker gates.
- Close passes. Default to one full review and a focused recheck of open items, changes and affected dependencies. Reopen only for a relevant change, invalid evidence or a concrete counterexample. Record the prior decision, trigger, impact and new closure test. Evaluate serious new risks separately. Rounds alone never establish acceptance.
- Decide development verification, test deployment, environment acceptance and release separately. Collect post-deployment evidence at that stage. Restore missing tools, data or environments within authorization and retest. Do not reduce load, skip checks, relax assertions or switch candidates to pass. Block only the step affected by a confirmed defect or missing requirement. State recovery conditions and keep independent work moving. No authority to deploy, pay, send externally or delete data is implied.
- Bind evidence to the candidate, artifacts and environment. Distinguish direct tests, third-party records and static conclusions. Report passed, failed, not run, not applicable and residual risks separately. Request only missing evidence when that is the sole gap. Close once all required evidence supports acceptance.
