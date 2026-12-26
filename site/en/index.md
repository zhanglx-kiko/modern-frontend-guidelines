---
layout: home
title: Modern Frontend Guidelines (Lingxiao Edition)
hero:
  name: Modern Frontend Guidelines
  text: Lingxiao Edition · v0.1.0
  tagline: Find a rule, review a change, or give an AI agent a task. Start with the user action and check the outcome.
  actions:
    - theme: brand
      text: Rule Quick Reference (122 Rules)
      link: /en/rule-reference
    - theme: alt
      text: Getting Started
      link: /en/getting-started
    - theme: alt
      text: Read Full Chinese Manual
      link: /guide/overview
    - theme: alt
      text: Scenarios and checklists
      link: /en/scenarios
    - theme: alt
      text: AI task prompts
      link: /en/ai

features:
  - title: Single Source of Truth (handbook/)
    details: All 122 formal rules, 20 chapters, and 170 registered sources (169 external, 169 verified, 1 internal LX) live in handbook/ and deterministically generate the manual, JSON dictionaries, gate matrices, Skill slices, and docs pages.
  - title: Real Static Probes & Fixtures
    details: Paired compliant/violation fixtures plus zero-side-effect in-memory production config probes verify ESLint 10, typescript-eslint 8.76, Stylelint 18, React Hooks, and Vue SFC rules in normal and CI environments.
  - title: Vanilla TS & 4 Framework Examples
    details: Includes a vanilla TypeScript Rule Explorer alongside runnable React 19 + Next.js 16, Vue 3.5 + Nuxt 4.7, Angular 22, and Svelte 5 + SvelteKit 3.5 apps verified with real Playwright Chromium tests. Next, Nuxt, and SvelteKit include SSR request-isolation checks. Angular is verified through a built CSR static preview.
  - title: Multi-AI Templates & Offline Agent Skill
    details: Provides ready-to-copy templates for Codex, Antigravity, Claude Code, Cursor, Copilot, and Junie, plus a standalone offline Agent Skill verified in an isolated directory.
---

## Language & Scope Notice

- The **authoritative normative specification** (full clauses, rationales, positive/negative code examples, and exception conditions) is maintained in **Simplified Chinese** under [the 20-chapter Chinese manual](../guide/overview).
- The **English documentation** provides project orientation, adoption guidance, and a complete generated [Rule Quick Reference](./rule-reference) covering all **122 active rules** with direct anchor links to each normative Chinese section.
- Licensed under **Apache License 2.0** (current development version: `0.1.0`, unreleased).
