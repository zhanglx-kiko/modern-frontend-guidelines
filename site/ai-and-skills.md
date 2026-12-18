---
title: AI 工具模板与独立 Agent Skill
description: 面向 Codex、Antigravity、Claude Code、Cursor、GitHub Copilot、JetBrains Junie 的模板与完全离线 Agent Skill。
---

# AI 编程工具模板与离线 Agent Skill

本手册从设计之初即同步面向人类工程师与 AI Coding Agent，提供“**常驻短规则模板（`ai/`）+ 按需加载离线技能包（`skills/modern-frontend-guidelines/`）**”两层结构，兼顾上下文效率与规则准确性。

## 1. 多 AI 工具规则模板（`ai/`）

| 模板路径                                 | 适用宿主                       | 说明                                                                           |
| ---------------------------------------- | ------------------------------ | ------------------------------------------------------------------------------ |
| `ai/AGENTS.md` / `ai/AGENTS.en.md`       | Codex、Antigravity、通用 Agent | 下游业务项目中英文总指引（含 Step-0 探查、核心红线与 14 条 AI 反模式防错清单） |
| `ai/CLAUDE.md`                           | Claude Code                    | 复制到业务项目根目录 `CLAUDE.md`                                               |
| `ai/.cursor/rules/lingxiao-frontend.mdc` | Cursor（含 `.en.mdc` 英文版）  | 带 glob 作用域的 Cursor 规则模板                                               |
| `ai/.github/copilot-instructions.md`     | GitHub Copilot                 | 仓库级 Copilot 自定义指令模板                                                  |
| `ai/.junie/guidelines.md`                | JetBrains Junie                | WebStorm / IntelliJ Junie 工程护栏模板                                         |

> 仓库根目录 `AGENTS.md` 仅约束维护本规范仓库自身；下游业务项目请使用 `ai/` 目录中的模板，不要混用。

## 2. 独立离线 Agent Skill（`skills/modern-frontend-guidelines/`）

遵循 [Agent Skills 开放规范](https://agentskills.io/specification)：

- **`SKILL.md`**：包含合法 Frontmatter（`name: modern-frontend-guidelines`、`description`、`license: Apache-2.0`）、Step-0 环境识别协议、冲突裁决顺序、高频 AI 反模式阻断表与 11 份内部领域切片索引。
- **`agents/openai.yaml`**：标准化显示名称与默认提示元数据。
- **`references/*.md`（11 份自动生成切片）**：由 `npm run generate` 从 `handbook/` 确定性切片生成（`01`–`10` 对全部 50 条规则实现无重叠、无遗漏的 1:1 划分，`11-gate-dictionary.md` 提供全量门禁速查）。
- **离线自包含验证**：`npm run verify:skills` 会将整个 Skill 目录复制到仓库外的独立临时目录中，核验零越界相对链接、零断链与全量规则 ID 覆盖。

详见 [第 19 章 AI 智能体协同编码专项](./guide/ch19)。
