# Frontend Engineering Rules (Lingxiao Standard · Downstream Project Guide v0.1.0)

This template is designed for downstream frontend application repositories, distilled from _Modern Frontend Guidelines (Lingxiao Edition)_ `v0.1.0` (20 chapters, 50 formal rules). Do not force downstream projects onto the handbook repo's own toolchain versions; always inspect the target repository first.

---

## 1. Pre-Edit Environment Check (Step-0, `FE-AGT-002`)

Before writing or refactoring code, read the target project's real configuration files:

1. **Runtime & Lockfile**: Inspect `package.json`, `engines`, `.nvmrc`, and the active lockfile (`package-lock.json` / `pnpm-lock.yaml` / `yarn.lock` / `bun.lock`). Keep the existing package manager and avoid unapproved dependencies or `--force` / `--legacy-peer-deps` workarounds (`FE-ENG-001`, `FE-ENG-002`).
2. **Framework, Rendering & Baseline**: Identify the real stack and versions (vanilla TS, React/Next.js, Vue/Nuxt, Angular, Svelte/SvelteKit), `tsconfig.json`, browser targets, and CSR/SSR/hydration boundaries. Do not assume unverified newer APIs.
3. **Reuse Existing Architecture**: Reuse the repository's existing components, design tokens, API clients, and error boundaries rather than introducing parallel libraries (`FE-CSS-003`, `FE-ARCH-001`, `FE-ARCH-002`).

---

## 2. Core Engineering Guardrails

- **Values & Control Flow (`FE-GEN-001`, `FE-JS-001`, `FE-JS-002`)**: Preserve legitimate `0`, `false`, and `""` via `??` / explicit nullish checks; default to `===`/`!==` (exclude `document.all` and limit `==` to intentional `x == null` nullish checks; ESLint `eqeqeq: smart` permits `null`, `typeof`, and same-type literal comparisons); forbid completion-altering jumps out of `finally`; choose `Promise.all` vs `Promise.allSettled` deliberately and never swallow rejections in empty `catch {}`.
- **Strict TypeScript (`FE-TS-001`, `FE-TS-002`)**: Handle every Promise explicitly (`no-floating-promises` with `ignoreVoid: false`); accept untrusted payloads as `unknown` and narrow at runtime with guards and discriminated unions; forbid explicit `any` or unchecked `as Target` casts.
- **Semantic HTML & Modern CSS (`FE-HTML-001`, `FE-HTML-002`, `FE-CSS-001..003`)**: Always declare `<button type="...">` inside forms (`type="button"` for non-submit actions); prefer native interactive elements; avoid meaningless duplicate declarations and same-block shorthand overrides; keep layouts reflowable at `320px` CSS width without page-level horizontal overflow.
- **Components & Framework Rules (`FE-CMP-001..002`, `FE-REACT-001..003`, `FE-VUE-001..002`, `FE-ANG-001..002`, `FE-SVELTE-001..002`)**: Keep a single source of truth and derive computed values purely (`computed` / `$derived` / pure render computation); honor React Hooks rules & Effect cleanup, Vue computed purity & `onWatcherCleanup`, Angular Signals & `DestroyRef`/`takeUntilDestroyed`, and Svelte 5 Runes `$effect` teardown.
- **SSR & Meta-Frameworks (`FE-SSR-001..004`)**: Never store per-request/user state in module-level server singletons; keep SSR HTML deterministic for hydration; keep Next.js App Router components server-first with leaf `'use client'`; reuse Nuxt `useFetch`/`useAsyncData` SSR payloads without duplicate client refetches; keep SvelteKit `load` state request-isolated and free of server secrets.
- **Network Contracts, Races & Idempotency (`FE-API-001`, `FE-API-002`, `FE-ASYNC-001`)**: Classify request construction, network transport, HTTP status (including `204`/`205`), stream read, JSON syntax, runtime contract/invariant violations, and abort cleanly; protect views against stale async responses with monotonic request tokens + `AbortController`; guard mutating submissions against double-submit.
- **UX, Forms & Accessibility (`FE-UX-001..002`, `FE-A11Y-001..003`)**: Cover normal, loading, empty, error, and recovery states; associate form errors programmatically; maintain keyboard operability, `:focus-visible`, safe focus restoration on dynamic removal, polite/assertive live announcements (`role="status"`/`role="alert"`), and `prefers-reduced-motion`.
- **Performance & Security (`FE-PERF-001..003`, `FE-SEC-001..002`)**: Clean up timers, listeners, observers, and requests on teardown; render untrusted text safely without unsanitized `innerHTML` / `dangerouslySetInnerHTML` / `v-html` / `{@html}`; never embed private secrets in client bundles or rely on frontend-only authorization.

---

## 3. High-Frequency AI Anti-Patterns to Reject

1. Missing `<button type="button">` inside `<form>` (`FE-HTML-001`).
2. Clickable `<div>`/`<span>` lacking keyboard/role/focus semantics (`FE-HTML-002`, `FE-A11Y-001`).
3. Using `||` fallback that clobbers `0`, `false`, or `""` (`FE-GEN-001`).
4. Casting `await res.json() as T` without status/runtime validation (`FE-TS-002`, `FE-API-001`).
5. Floating Promises or empty `.catch(() => {})` (`FE-TS-001`, `FE-JS-002`).
6. Mirroring derived values via `useEffect`/`watch`/`$effect` (`FE-CMP-001`, `FE-REACT-003`).
7. Race conditions letting stale responses overwrite newer selections (`FE-ASYNC-001`).
8. Dropping focus to `document.body` when a focused button re-renders or disappears (`FE-A11Y-001`).
9. Module-level mutable server state leaking across SSR requests (`FE-SSR-001`, `FE-SSR-004`).
10. Over-broad `'use client'` or duplicate client refetch after SSR (`FE-SSR-002`, `FE-SSR-003`).
11. Unsanitized HTML injection or secrets exposed in public client env vars (`FE-SEC-001`, `FE-SEC-002`).
12. Fixed-width containers overflowing `320px` viewports (`FE-CSS-002`).
13. Silencing linters, widening ignores, weakening assertions, or swallowing exit codes (`FE-AGT-003`, `FE-GATE-001`, `FE-GATE-002`).
14. Claiming build success or screenshots prove real interactive E2E behavior (`FE-AGT-001`, `FE-TEST-002`).

---

## 4. Honest Delivery Verification (`FE-AGT-001`, `FE-AGT-003`)

Run the project's real format, lint, typecheck, unit, build, and browser tests. Report each command and exit status separately, never disguise build/static/mock passes as full browser verification, and explicitly list unverified, failed, or non-applicable items.

## Support scope and acceptance

- Apply a **current-only baseline** only if the user explicitly confirms all three conditions. The project is not in service, existing data may be discarded, and no old version needs support. Otherwise honor existing obligations. Reconfirm scope and data protection at launch, when data must be retained or a new external commitment arises. Protect the data and avoid adding compatibility on your own in the meantime.
- In that scope, make breaking changes directly in current contracts, schemas, settings and initialization seeds. Update all controlled callers together. Remove legacy APIs, names, readers, detection, dual paths, fallbacks, bridges, runtime schema patching and cross-version upgrade, conversion, repair and backfill tooling. Remove their dependencies, fixtures, upgrade checks and packaging entries across clients, services, databases, SDKs, generated files, examples, CI and deployment. No switches, stubs, renamed or archived implementations. Document only current behavior and procedures. Drop obsolete comparisons, commands, migration paths and references without a removal log. Do not revive them in later tasks.
- Preserve current functionality, permissions, audit trails, idempotency, transactions, key rotation, retries, compensation, recovery and assertions. Check source, callers and shipped artifacts against clean setup, seeds, interrupted same-version recovery, repeats, invalid input and final state. Legacy import and upgrade tests are out of scope. Rebuilds, wipes, deleting volumes or external material and rewriting Git history require separate permission. Check ownership, users and impact first. Stop the affected operation for real data, shared resources or unclear ownership. Installers must never erase data by default.
- Agree on goals, supported scope, exclusions, baseline, candidate and stage criteria before work. Explain any change, impact and retest scope. Identify authoritative data, decision owners, invariants, valid transitions, transaction and recovery boundaries. Exercise real entry points and isolated real dependencies as relevant. Prove that races and faults occurred. Check valid and invalid input, denial, duplicates, reordering, timeout, interruption, partial success and recovery against independent expectations, persisted effects, files, receipts and audit records. Never derive expected values from the subject or rely solely on success responses, logs, empty queues, builds or test counts.
- Reviews are read-only by default. Consolidate initial findings by cause with stable IDs, requirement, trigger, expected and actual outcomes, impact, evidence, fix and closure criteria. Separate reproduced and statically proven defects, mandatory deviations, faulty test models, existing debt, unverified behavior, missing prerequisites and suggestions. Report no findings plainly. Retain failing cases and rerun them with controls and affected paths. After two failed returns, compare both fixes, minimize the case and examine ownership and duplicate decisions. Check missed state combinations together. Avoid patch stacking, line-count splits and weaker gates.
- Close passes. Default to one full review and a focused recheck of open items, changes and affected dependencies. Reopen only for a relevant change, invalid evidence or a concrete counterexample. Record the prior decision, trigger, impact and new closure test. Evaluate serious new risks separately. Rounds alone never establish acceptance.
- Decide development verification, test deployment, environment acceptance and release separately. Collect post-deployment evidence at that stage. Restore missing tools, data or environments within authorization and retest. Do not reduce load, skip checks, relax assertions or switch candidates to pass. Block only the step affected by a confirmed defect or missing requirement. State recovery conditions and keep independent work moving. No authority to deploy, pay, send externally or delete data is implied.
- Bind evidence to the candidate, artifacts and environment. Distinguish direct tests, third-party records and static conclusions. Report passed, failed, not run, not applicable and residual risks separately. Request only missing evidence when that is the sole gap. Close once all required evidence supports acceptance.
