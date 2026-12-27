---
title: Getting Started
description: Adopt Modern Frontend Guidelines (Lingxiao Edition) in downstream projects or run the full local verification suite.
---

# Getting Started

_Modern Frontend Guidelines (Lingxiao Edition)_ (`v1.0.0`, Apache-2.0) is designed for progressive adoption across frontend teams and AI coding agents.

No installation is required to read or adopt the text. Pick a [scenario](./scenarios#search), open its rule, then record results with the [development](./scenarios#development) or [review checklist](./scenarios#review). Search for `FE-ASYNC-001` or `feasync001`. Offline, search the root Chinese manual by full ID. Maintainers can run `npm run docs:pdf` after setup to produce a local copy under `target/pdf/`. See `docs/print.md` for checks.

## 1. Adopting in a Downstream Frontend Project

1. **Inspect your existing stack first (`FE-AGT-002`)**: Keep your repository's existing package manager, lockfile, Node baseline, and framework versions. Never bypass peer conflicts with `--force` or `--legacy-peer-deps` (`FE-ENG-001`).
2. **Browse applicable rules**: Start from the [138-Rule Quick Reference](./rule-reference) to find the rules for your stack (TypeScript, React/Next.js, Vue/Nuxt, Angular, Svelte/SvelteKit, API contracts, accessibility, security, testing), then read the full text: English in `generated/handbook.en.md`, with the Chinese chapters as the authoritative wording if the two ever differ.
3. **Choose [AI task prompts](./ai) or optional templates**:
   - Copy `ai/AGENTS.en.md` (or `ai/AGENTS.md`), `ai/CLAUDE.md`, `ai/.cursor/rules/lingxiao-frontend.en.mdc`, `ai/.github/copilot-instructions.md`, or `ai/.junie/guidelines.md` into your application repo.
   - Load the standalone offline Agent Skill at `skills/modern-frontend-guidelines/` if your agent supports the Agent Skills specification.

## 2. Running Full Local Verification in This Repository

Requires Node.js `^24.15.0` (verified on `24.24.0 LTS` / `npm 11.21.3`):

```bash
# Clean install root + all 5 isolated subprojects, plus Playwright Chromium
# Start here with no node_modules. The installer uses only Node built-ins.
npm run ci:all
npx playwright install chromium

# Full unified verification (core verify + bilingual VitePress docs + all 4 framework examples with SSR/CSR coverage)
npm run verify:all

# Or run each gate individually:
npm run verify
npm run docs:build && npm run verify:docs
npm run verify:examples
```
