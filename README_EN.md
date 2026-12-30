# Modern Frontend Guidelines (Lingxiao Edition)

[简体中文](./README.md) · **English**

**Executable modern frontend engineering guidelines for frontend developers, quality-governance teams, and AI coding agents.**

- **Chinese Name**: 《现代前端开发手册（凌霄版）》
- **Current release** [`v1.0.1`](https://github.com/zhanglx-kiko/modern-frontend-guidelines/releases/tag/v1.0.1) · 2026-12-30
- **Repository**: https://github.com/zhanglx-kiko/modern-frontend-guidelines
- **License** [Apache License 2.0](./LICENSE) · [Distribution policy](./docs/architecture-and-decisions.md#2-开源许可证与发布边界)

> **Language Coverage Notice**: The authoritative normative handbook is written in Simplified Chinese ([`现代前端开发手册（凌霄版）.md`](./%E7%8E%B0%E4%BB%A3%E5%89%8D%E7%AB%AF%E5%BC%80%E5%8F%91%E6%89%8B%E5%86%8C%EF%BC%88%E5%87%8C%E9%9C%84%E7%89%88%EF%BC%89.md)), generated from `handbook/`. [`generated/rule-reference.en.md`](./generated/rule-reference.en.md) and the VitePress English portal (`site/en/`) provide orientation and a concise index, and [`generated/handbook.en.md`](./generated/handbook.en.md) carries the **full English text of every rule** — requirements, rationale, examples, exceptions, verification. If the English and Chinese ever disagree, the Chinese text wins.

---

## Start with your task

Read the [English rule index](./generated/rule-reference.en.md) or save the [Chinese manual](./现代前端开发手册（凌霄版）.md) for offline use. Reading, reviewing, and copying instructions require no installation.

- Use the [scenario guide and development and review checklists](./site/en/scenarios.md). For stale search results, look up `FE-ASYNC-001` and check what happens when the older request fails last.
- Choose one of [nine task prompts](./skills/modern-frontend-guidelines/workflows.md) and supply your stack, permissions, and expected outcome. The standalone Skill directory includes its own references.
- To adopt checks, download the tagged source and follow the [downstream setup guide](./downstream/README.md). Merge the relevant settings on a branch and keep the project’s existing lockfile. All package manifests use `private: true` to prevent npm publication.
- For print, run `npm run docs:pdf` after setting up the repository tools and Chromium. See the [local PDF guide](./docs/print.md).

## Handbook Capabilities (`v1.0.1`)

1. **Structured Single Source of Truth (SSoT)**: All **20** chapters (`01`–`20`), 22 controlled domains, and 187 registered sources (186 external, 186 verified, 1 internal LX) live in `handbook/` and are validated against `schemas/*.schema.json` (Ajv 8.20.0).
2. **138 Formal Active Rules**: **74 Mandatory (`强制`)**, **56 Recommended (`推荐`)**, and **8 Reference (`参考`)**, spanning general conventions, HTML/DOM, modern CSS, JavaScript, TypeScript, component state/dataflow, React 19, Vue 3.5, Angular 22, Svelte 5, Next.js/Nuxt/SvelteKit SSR, API contracts & async races, UX/accessibility, browser compatibility & performance, frontend security, Node engineering, architecture, testing, AI agent collaboration, and automated quality gates.
3. **Deterministic Derived Artifacts & No-Write Drift Checks**: `npm run generate` creates 317 deterministic artifacts from `handbook/`, including the Chinese and English manuals, `generated/` dictionaries and Rule Explorer data, 10 Skill chapter slices, one dictionary, 138 single-rule cards, the machine-readable Skill router, and all 20 VitePress chapter pages plus the English quick reference. `npm run check:generated` verifies zero drift and zero extra files without writing to disk.
4. **Real Linter & Typecheck Toolchain with Structured Probes**: ESLint 10.17 (Flat Config), `typescript-eslint` 8.76 (real TS type info, `ignoreVoid: false`), TypeScript 6.0.3 (`strict`), Stylelint 18.2, Prettier 3.10, `eslint-plugin-react-hooks` 7.1, and `eslint-plugin-vue` 10.13 directly enforce **36 formal rules (54 distinct `ruleKey` values, including Angular and Svelte subproject keys)** verified against **154 fixtures (77 compliant and 77 violations)** plus zero-side-effect production config probes in both normal and `CI=true` environments (`npm run verify:fixtures`).
5. **Upgraded Vanilla TypeScript Reference App (`Rule Explorer`)**: [`examples/rule-explorer/`](./examples/rule-explorer/) loads all 138 rules from the generated index with 20-chapter select filtering, level/keyword/compact-ID search, shareable URL query state & Back/Forward history sync, invalid URL fallback without 404s, clipboard copy actions, Unicode code-point contract enforcement, stale-response protection, and `320px`/`1280px` keyboard focus return.
6. **Four Runnable Framework Examples with Layered Rendering Coverage**: Isolated lockfiles avoid peer conflicts cleanly without `--force`/`--legacy-peer-deps` (see [`docs/framework-compatibility.md`](./docs/framework-compatibility.md)):
   - [`examples/react-next/`](./examples/react-next/README.md) — React `19.3.1` + Next.js `16.5.2` App Router (root ESLint covers React/TSX static checks; Server Component SSR, request isolation, leaf Client Component, browser `localStorage` persistence + stateless server checklist validation with anti-double-submit guard)
   - [`examples/vue-nuxt/`](./examples/vue-nuxt/README.md) — Vue `3.5.47` + Nuxt `4.7.1` (root ESLint covers Vue/SFC static checks; pure `computed`, `onWatcherCleanup`, `useState` + `useFetch` SSR payload reuse with zero duplicate client fetch and zero hydration warnings across query & header-only cases)
   - [`examples/angular/`](./examples/angular/README.md) — Angular `22.3.3` + `angular-eslint 22.8.0` (independent Angular lint, standalone Signals, `strictTemplates`, `DestroyRef`/`takeUntilDestroyed`, HTTP retry recovery, live derived notice & safe empty-reset focus return; static preview only)
   - [`examples/svelte-kit/`](./examples/svelte-kit/README.md) — Svelte `5.61.1` + SvelteKit `3.5.2` + `@sveltejs/adapter-node 6.0.7` (independent `svelte-check` and Svelte lint, Runes `$state`/`$derived`/`$effect` teardown, per-request server `load`, browser `localStorage` persistence + native POST plus progressive `deserialize` validation with cancellation and a deadline)
7. **Bilingual VitePress Documentation Site & Search (`site/`)**: Built with VitePress `1.6.4` and a shared build/client MiniSearch tokenizer supporting full/compact rule IDs, Chinese/English keywords, multi-term queries, framework APIs, tool rule keys, `/modern-frontend-guidelines/` base path, stable `#fe-xxx-nnn` anchors, and `320px` mobile drawer (`npm run docs:build && npm run verify:docs`).
8. **Offline Skill and AI templates**. The self-contained Skill and [downstream instructions](./ai/README.md) support Codex, Antigravity, Claude Code, Cursor, Copilot and Junie.

---

## Key Entry Points

- **Full Chinese Manual (Generated)**: [`现代前端开发手册（凌霄版）.md`](./%E7%8E%B0%E4%BB%A3%E5%89%8D%E7%AB%AF%E5%BC%80%E5%8F%91%E6%89%8B%E5%86%8C%EF%BC%88%E5%87%8C%E9%9C%84%E7%89%88%EF%BC%89.md)
- [Full English manual](./generated/handbook.en.md) with examples and verification guidance for each rule
- **English Rule Quick Reference (Summary Index)**: [`generated/rule-reference.en.md`](./generated/rule-reference.en.md)
- **Automated & Manual Gate Coverage Matrix**: [`generated/gate-matrix.md`](./generated/gate-matrix.md)
- **Machine-Readable Rule Dictionary**: [`generated/rules.json`](./generated/rules.json)
- **Governance, Tooling, Compatibility, Decisions, Roadmap & Release Checklist**: [`docs/rule-authoring-and-governance.md`](./docs/rule-authoring-and-governance.md) · [`docs/tooling-and-coverage.md`](./docs/tooling-and-coverage.md) · [`docs/framework-compatibility.md`](./docs/framework-compatibility.md) · [`docs/architecture-and-decisions.md`](./docs/architecture-and-decisions.md) · [`docs/roadmap.md`](./docs/roadmap.md) · [`docs/release-checklist.md`](./docs/release-checklist.md)
- **Downstream AI Templates, Offline Skill**: [`ai/README.md`](./ai/README.md) · [`ai/AGENTS.en.md`](./ai/AGENTS.en.md) · [`skills/modern-frontend-guidelines/SKILL.md`](./skills/modern-frontend-guidelines/SKILL.md)

---

## Repository Maintenance and Verification

### Prerequisites

- **Node.js**: `^24.15.0` (verified baseline: **Node.js `24.24.0` LTS** + **npm `11.21.3`**, within the joint support range of Stylelint 18.2, Vitest 5.1, and Nuxt 4.7; excludes unsupported Node 25).
- **Playwright Chromium**: Install once from the repo root (`npx playwright install chromium`).

### Unified Commands

```bash
# Clean install across root + all 5 isolated subprojects, plus Playwright Chromium
# Start here with no node_modules. The installer uses only Node built-ins.
npm run ci:all
npx playwright install chromium

# Full end-to-end verification (core verify + bilingual VitePress docs + all 4 framework examples with SSR/CSR coverage)
npm run verify:all

# Or run each gate individually:
npm run verify
npm run docs:build && npm run verify:docs
npm run verify:examples

# Optional online source check, separate from verify:all
npm run verify:sources:online -- --json=target/source-online-verification.json
```

---

## Honest Verification Boundaries (`FE-AGT-001`)

- Run `npm run test:e2e` for Rule Explorer and executable handbook examples. Chromium checks form recovery, table selection after sorting, tab focus, downloaded bytes and object URL cleanup.
- Root and subproject static configs enforce **36 formal rules (72 checker entries with 54 distinct `ruleKey` values)** directly (full list and known blind spots in the gate matrix); Angular and Svelte examples run their respective `angular-eslint` and `eslint-plugin-svelte` checks locally, with those keys registered in the handbook and exercised by `verify:fixtures` through each subproject's own config. Warn-level slices do not block CI and are confirmed in review.
- Browser E2E tests run in **Playwright Chromium only** (`1280px` desktop and `320px` narrow mobile CSS viewports). Physical mobile devices, Firefox, Safari and real screen readers (NVDA, VoiceOver, JAWS) were outside this test run. Check [GitHub Actions](https://github.com/zhanglx-kiko/modern-frontend-guidelines/actions/workflows/verify.yml) for the commit behind the release tag.
- `npm run verify:sources:online` is an explicit network-level check for each non-`LX` source URL. It uses low concurrency and retries transient network, rate-limit, and server errors. It does not prove that a browser can read challenge pages or that a cited section exists.

See [`AGENTS.md`](./AGENTS.md) and [`CONTRIBUTING.md`](./CONTRIBUTING.md) before contributing changes.
