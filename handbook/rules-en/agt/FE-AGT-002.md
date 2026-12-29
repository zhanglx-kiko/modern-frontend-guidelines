## Requirements

Before writing, refactoring, or fixing any front-end business code, an AI Coding Agent **must first complete the pre-change environment check (Step-0)**, based on the target repository's real files, actual runtime versions, and effective business contracts; do not start writing from guesses or default preferences:

1. **Check the package manager, lockfile, and runtime environment**:
   - First read the target root directory's and sub-projects' `package.json`, the actual lockfile (`package-lock.json` / `pnpm-lock.yaml` / `yarn.lock` / `bun.lock`), and `engines` / `.nvmrc` / `packageManager`;
   - Strictly follow the project's established package manager and script commands; **do not add third-party dependencies, upgrade major versions, or replace the lockfile without the project owner's explicit approval**.
2. **Check the framework major version, compilation configuration, and rendering boundaries**:
   - Read `tsconfig*.json`, build configuration, lint configuration, and real entry source code, and establish the project's framework and version (for example native TypeScript, React, Vue, Angular, Svelte, Next.js App Router, Nuxt, SvelteKit; specific versions are always governed by the target repository's lockfiles, and no version numbers are listed here, since they would go stale and mislead), rendering mode (CSR / SSR / SSG), and browser baseline;
   - When information is missing, handle it in a conservatively compatible way; do not assume the target environment is the highest version, and do not apply incompatible APIs in old-version or heterogeneous projects.
3. **Inventory and reuse the existing component library, request wrappers, and design variables**:
   - Before changing UI or adding features, first search the repository's existing base components, form controls, state/API wrappers, and CSS custom properties (design tokens);
   - **Existing components and design variables must be reused first; never introduce a second component library or an additional atomic-CSS framework on your own, or hard-code in business styles a parallel palette and spacing system detached from theme variables**;
   - Do not copy a parallel wrapper that only changes the class name or color without checking existing components first (for example, having `SearchInput`, `NewSearchInput`, and `CustomSearchBox` coexist); parallel wrappers cause already-fixed focus management, keyboard support, and `320px` reflow to regress entirely in the newly created component. When a new component is truly needed, state the difference in review (when an existing component lacks the required accessibility semantics or custom interaction and forcing in branches would break its clarity, a dedicated new component is allowed with the non-reuse reason stated).
4. **Check against the back-end contract**. Trace from the page call to adapters, generated types, and the current API definition, checking permissions, units, null values, enums, and write receipts. On conflict, list both sides' paths and the fields awaiting adjudication; do not secretly fill in default values to make the page look normal.
5. **Respect workspace and instruction-file boundaries**:
   - Prefer reading the target repository's `AGENTS.md` and configured Agent Skill constraints; before changing anything, check existing workspace diffs and do not overwrite or clean up others' uncommitted code.

**Use one real task to decide the scope of reuse.** When asked to "add a delete confirmation to the detail page", first find the existing dialog on the list page and check title association, the dangerous action, duplicate-submission prevention while waiting, retention on failure, and focus return on close. If only the button text differs, pass in the copy. If different permissions or partial success in a batch are needed, put the business branching at the call site. The triggered convention for projects not yet in production to maintain only the current baseline is covered by `FE-AGT-007`, separate from Step-0; do not enable it on a guess.

## Rationale and typical failure consequences

If an AI agent skips the environment check and generates code directly from a "common template", it easily leaves a mess that is hard to clean up:

- Arbitrarily introducing Tailwind class names or large inline styles in a project driven by native CSS variables, forming two mutually conflicting theme systems and breaking dark mode across the board and responsive breakpoints;
- Running `npm install` directly in a repository using `pnpm-lock.yaml`, introducing a conflicting `package-lock.json` and polluting the workspace;
- Introducing an old-version state library conflicting with the major version in a React project, or secretly installing an extra UI framework in a native TypeScript demo project, causing bundle-size surges, style fragmentation, and high review rework costs.

## Positive example

```markdown
### AI pre-change environment check record (Step-0)

- **Package manager and lockfile**: the root directory has `package-lock.json` and `engines.node: "^24.15.0"` -> use only `npm`, add no dependencies.
- **Tech stack and rendering mode**: reading `package.json` and `examples/rule-explorer/src/main.ts` confirms a framework-free TypeScript 6.0 strict + Vite 8 client application.
- **Existing design variables and controls**: reading `examples/rule-explorer/src/styles.css`, reuse the existing `--bg-surface`, `--border-hairline`, `--accent-primary`, `--text-primary`, and `.btn-secondary` styles; follow the file's directly declared spacing values such as `gap: 0.5rem` and `padding: 0.45rem 0.875rem` instead of creating a parallel variable system.
```

```css
/* Positive example: reuse the project's existing semantic design tokens, so visuals, focus outline, and theme stay consistent */
.rule-reset-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 0.45rem 0.875rem;
  /* No hard-coded fallback: a missing token should fail visibly, not be papered over by a fallback color */
  background-color: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-md);
  color: var(--text-primary);
}
```

## Negative example

```ts
// Violation: never checked that the target project is plain TS with an existing CSS-variable system — brings in new dependencies, hard-codes a parallel palette, and bypasses the project's own wrappers
import axios from 'axios'; // the repo doesn't use axios; added anyway, unasked
import 'bootstrap/dist/css/bootstrap.min.css'; // a second CSS library that fights the existing design system

export async function loadRules(): Promise<unknown> {
  const res = await axios.get('/index.json');
  return res.data;
}

export function renderCard(title: string): string {
  // Hard-coded parallel colors and fonts, ignoring the theme variables and the existing button component
  return `<div style="background:#1e293b;color:#f8fafc;padding:19px;border-radius:14px">${title}</div>`;
}
```

The above negative example, without checking the repository's current state, introduces a duplicate networking library and a parallel CSS framework, and uses hard-coded inline color values to thoroughly destroy the original project's design consistency and dependency discipline.

## Exceptions and non-applicability

- A brand-new blank repository (with no `package.json`, components, or design variables yet) may create the initial tech stack and design-variable baseline after confirming the selection with the project owner.
- A tech-stack upgrade or design-system migration task formally authorized by the project owner may introduce the target new system within the authorization boundary and retire the old system as planned, but must still verify the current state before acting and write out the migration scope clearly.
- Maintaining only the current baseline for a project not yet in production is a triggered convention, not a default exception; see `FE-AGT-007`. Do not enable it before item-by-item confirmation.

## Verification and coverage boundaries

- **Manual review only (`manual-only`)**: whether the tech stack was blindly guessed and whether existing components and design variables were reused are cross-file engineering semantic judgments, to be checked in code review against `package.json`, lockfile changes, style source code, and the environment-check record in the AI delivery notes.
