---
title: AI development and review tasks
description: Copy a frontend task prompt, find offline rule cards and review observable outcomes.
---

# AI development and review tasks

[Pick a prompt](#choose-a-task-prompt) and fill in the paths, acceptance criteria and permitted actions. No extension or handbook toolchain is required. See the [development checklist](./scenarios.md#development), [review checklist](./scenarios.md#review) or [中文](../ai-and-skills.md).

## Try a read-only review

For a [filtered list](./scenarios.md#search), define the expected result before inspecting the code. Give the reviewer this task.

> Review order search in read-only mode. Start A, then B. Make B succeed before A fails. Check that results, loading state and error feedback all reflect B. Report code locations, actual completion order, visible outcomes and retest criteria. If you cannot control response order, identify what you can still establish and which paths lack evidence.

Check stale responses against [FE-ASYNC-001](./rule-reference.md#fe-async-001). Then finish A while B is pending. An early completion must leave B's loading indicator intact. Separate static findings from observations under [FE-AGT-001](./rule-reference.md#fe-agt-001). In [Rule Explorer](../examples.md), practice with detail requests. List filtering runs locally.

## Reuse the guidance offline

- **Project instructions.** Merge one template from `ai/` into your existing instructions. Choose `AGENTS.md` or `AGENTS.en.md` for a general agent, `CLAUDE.md` for Claude Code, one language under `.cursor/rules/` for Cursor, `.github/copilot-instructions.md` for Copilot or `.junie/guidelines.md` for Junie. Confirm the actual file and scope used. The handbook root instructions apply only to handbook maintenance.
- **Standalone rules.** Copy the entire `skills/modern-frontend-guidelines/` directory. Keep `SKILL.md`, `workflows.md`, `agents/`, `scripts/`, `rules/` and `references/` together. Open the Markdown directly or give your agent the local path. Check the lockfile, framework version and rendering mode first. Open `rules/<ID>.md` directly for known IDs. Each rule has an English title and summary. For the full English text of every rule, open [`generated/handbook.en.md`](https://github.com/zhanglx-kiko/modern-frontend-guidelines/blob/v1.0.1/generated/handbook.en.md) in the source package. The Simplified Chinese handbook remains authoritative when wording differs.
- **Find a rule.** Start with `rules/FE-ASYNC-001.md` for request order. Add `rules/FE-TEST-001.md` for test design. Search only matching dictionary lines or run `node scripts/lookup.mjs AbortController` in the skill directory. Never read entire indexes. Verify scope and versions, then extract only the linked clause if needed. Choose T0–T3 checks by impact.

<!-- @include: ../../skills/modern-frontend-guidelines/workflows.md#en -->
