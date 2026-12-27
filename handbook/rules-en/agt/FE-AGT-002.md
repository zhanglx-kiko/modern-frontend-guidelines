## Requirements

Before writing, refactoring, or fixing any front-end business code, an AI Coding Agent **must first complete the pre-change environment check (Step-0)**, based on the target repository's real files, actual runtime versions, and effective business contracts; do not start writing from guesses or default preferences:

1. **Check the package manager, lockfile, and runtime environment**:
   - First read the target root directory's and sub-projects' `package.json`, the actual lockfile (`package-lock.json` / `pnpm-lock.yaml` / `yarn.lock` / `bun.lock`), and `engines` / `.nvmrc` / `packageManager`;
   - Strictly follow the project's established package manager and script commands; **do not add third-party dependencies, upgrade major versions, or replace the lockfile without the project owner's explicit approval**.
2. **Check the framework major version, compilation configuration, and rendering boundaries**:
   - Read `tsconfig*.json`, build configuration, lint configuration, and real entry source code, and establish the project's framework and version (for example native TypeScript, React, Vue, Angular, Svelte, Next.js App Router, Nuxt, SvelteKit; specific versions are always governed by the target repository's lockfiles, and no version numbers are listed here to avoid expiry misleading), rendering mode (CSR / SSR / SSG), and browser baseline;
   - When information is missing, handle it in a conservatively compatible way; do not assume the target environment is the highest version, and do not apply incompatible APIs in old-version or heterogeneous projects.
3. **Inventory and reuse the existing component library, request wrappers, and design variables**:
   - Before changing UI or adding features, first search the repository's existing base components, form controls, state/API wrappers, and CSS custom properties (design tokens);
   - **Prefer reusing existing components and design variables; strictly do not introduce a second component library or an additional atomic-CSS framework on your own, or hard-code in business styles a parallel palette and spacing system detached from theme variables**.
4. **Check against the back-end contract**. Trace from the page call to adapters, generated types, and the current API definition, checking permissions, units, null values, enums, and write receipts. On conflict, list both sides' paths and the fields awaiting adjudication; do not secretly fill in default values to make the page look normal.
5. **Respect workspace and instruction-file boundaries**:
   - Prefer reading the target repository's `AGENTS.md` and configured Agent Skill constraints; before changing anything, check existing workspace diffs and do not overwrite or clean up others' uncommitted code.

**Projects not yet in production maintain only the current baseline (a triggered convention separate from Step-0).** Before enabling, the confirmation process must be followed: confirm with the project owner item by item that the project is not yet formally in production, existing data is disposable, and old versions need not be supported, and record the confirmation conclusion; if any item is unconfirmed or the answer is ambiguous, do not enable it, and observe existing support commitments and gradual evolution (see `FE-ARCH-002`). Mistaken triggering would delete compatibility and migration paths that still need retaining, at high cost; do not enable it on your own based on "it looks like it hasn't launched yet". When the project formally enters production, data must be retained, or new external commitments are added, re-confirm the support and protection scope. Before confirmation, protect the data and do not add compatibility on your own.

- Directly revise current requirements, contracts, models, configuration, initialization definitions, and seeds, allowing breaking adjustments. Update all controlled callers at once. Delete entry points, interfaces, fields, aliases, configuration, protocols and parsing, probing, compatibility branches, dual-read/dual-write, bridges, fallbacks, and runtime structure-filling logic kept only for old versions.
- Delete cross-version upgrade, migration, backfill, supplementary-entry, takeover, conversion, old-data correction, and old-structure restoration scripts, parameters, commands, dependencies, and entry points. Synchronously clean up all ends, the database, SDKs, generated code, examples, tests, fixtures, mock data, templates, deployment, CI, quality checks, packaging, and deliverables. Delete old samples and cross-version special acceptance; do not retain old implementations through renaming, comments, empty shells, deprecation markers, switches, or archiving.
- Formal documentation writes only the current design, contracts, operations, and acceptance. Clean up old architecture, migration routes, version comparisons, old-version compatibility matrices, old commands and format descriptions, and their directories and references. No incompatibility statement or deletion list is needed, and subsequent tasks must not require restoration. Retain auditing, operation records, idempotency, permissions, transactions, key rotation, retries, compensation, and same-version recovery needed by current business; strictly do not weaken functionality, security, or assertions.
- Check source code, call chains, and actual artifacts, and verify by impact: clean first install, current seeds, same-version interruption recovery, duplicate protection, illegal-input rejection, and business terminal state; there is no need to verify old-version upgrades or imports. Clearing databases, deleting volumes, deleting external materials, rewriting Git history, and actual rebuilding require separate authorization. First check the target, ownership, users, and impact; on encountering real data, shared resources, or unclear ownership, stop the corresponding operation. Installers must not clear data by default.

Judge the frontend by business version. For example, when retiring a form field not yet in production, check the form, requests, generated client, mock data, and final build bundle. Browser support scope, accessibility requirements, and offline data still in use must be checked separately.

## Rationale and typical failure consequences

If an AI agent skips the environment check and generates code directly from a "common template", it easily creates hard-to-clean engineering pollution:

- Arbitrarily introducing Tailwind class names or large inline styles in a project driven by native CSS variables, forming two mutually conflicting theme systems and breaking dark mode across the board and responsive breakpoints;
- Running `npm install` directly in a repository using `pnpm-lock.yaml`, introducing a conflicting `package-lock.json` and polluting the workspace;
- Introducing an old-version state library conflicting with the major version in a React project, or secretly installing an extra UI framework in a native TypeScript demo project, causing bundle-size surges, style fragmentation, and high review rework costs.

## Positive example

```markdown
### AI pre-change environment check record (Step-0)

- **Package manager and lockfile**: the root directory has `package-lock.json` and `engines.node: "^24.15.0"` -> use only `npm`, add no dependencies.
- **Tech stack and rendering mode**: reading `package.json` and `examples/rule-explorer/src/main.ts` confirms a framework-free TypeScript 6.0 strict + Vite 8 client application.
- **Existing design variables and controls**: reading `examples/rule-explorer/src/styles.css`, reuse the existing `--color-surface`, `--color-border`, `--color-accent`, and `.secondary-btn` styles; do not create a parallel variable system.
```

```css
/* Positive example: directly reuse the project's existing semantic design variables, keeping visuals, focus outline, and theme consistent */
.rule-reset-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
  padding: var(--space-md);
  /* No hard-coded fallback value: a missing token should surface as a problem rather than being masked by a fallback color */
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  color: var(--color-text);
}
```

## Negative example

```ts
// Violation: without checking that the target project is native TS + an existing CSS variable system, arbitrarily introducing new dependencies, hard-coding a parallel palette, and bypassing the project's existing wrappers
import axios from 'axios'; // The original repository does not use axios, yet a dependency is added unilaterally
import 'bootstrap/dist/css/bootstrap.min.css'; // Introducing a second style library conflicting with the original design system

export async function loadRules(): Promise<unknown> {
  const res = await axios.get('/index.json');
  return res.data;
}

export function renderCard(title: string): string {
  // Hard-coding parallel color values and fonts, ignoring the original theme CSS variables and existing button components
  return `<div style="background:#1e293b;color:#f8fafc;padding:19px;border-radius:14px">${title}</div>`;
}
```

The above negative example, without checking the repository's current state, introduces a duplicate networking library and a parallel CSS framework, and uses hard-coded inline color values to thoroughly destroy the original project's design consistency and dependency discipline.

## Exceptions and non-applicability

- A brand-new blank repository (with no `package.json`, components, or design variables yet) may create the initial tech stack and design-variable baseline after confirming the selection with the project owner.
- A tech-stack upgrade or design-system migration task formally authorized by the project owner may introduce the target new system within the authorization boundary and retire the old system as planned, but must still verify the current state before acting and write out the migration scope clearly.
- Maintaining only the current baseline for a not-yet-deployed project is a triggered arrangement, not a default exception: before enabling it, confirm item by item that the project is not yet formally deployed, existing data may be discarded, and old versions need not be supported, and record the conclusion; if any item is unconfirmed or ambiguous, do not enable it and follow existing support commitments and gradual evolution.

## Verification and coverage boundaries

- **Manual review only (`manual-only`)**: whether the tech stack was blindly guessed and whether existing components and design variables were reused are cross-file engineering semantic judgments, to be checked in code review against `package.json`, lockfile changes, style source code, and the environment-check record in the AI delivery notes.
