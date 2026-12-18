# AI 编程工具接入指引总览（`ai/`）

本目录提供面向**下游前端业务项目**的 AI 编码规则模板，均源自《现代前端开发手册（凌霄版）》（Modern Frontend Guidelines `v0.1.0` 二十章 50 条正式规则基线）。

> [!IMPORTANT]
> 本目录面向**外部业务项目**复制采用；维护《现代前端开发手册（凌霄版）》本仓库自身请查阅仓库根目录 [`AGENTS.md`](../AGENTS.md)，两者职责严格分离。

## 模板清单与适用工具

| 文件路径                                                                             | 目标 AI 工具 / 宿主                               | 接入方式                                                 |
| ------------------------------------------------------------------------------------ | ------------------------------------------------- | -------------------------------------------------------- |
| [`AGENTS.md`](./AGENTS.md)                                                           | Codex、Antigravity、通用支持 `AGENTS.md` 的 Agent | 复制为业务项目根目录 `AGENTS.md`（或合并进既有规则文件） |
| [`AGENTS.en.md`](./AGENTS.en.md)                                                     | 英文/跨国团队的 Codex、Antigravity、通用 Agent    | 复制为业务项目根目录 `AGENTS.md`                         |
| [`CLAUDE.md`](./CLAUDE.md)                                                           | Claude Code                                       | 复制为业务项目根目录 `CLAUDE.md`                         |
| [`.cursor/rules/lingxiao-frontend.mdc`](./.cursor/rules/lingxiao-frontend.mdc)       | Cursor（中文）                                    | 复制到业务项目 `.cursor/rules/lingxiao-frontend.mdc`     |
| [`.cursor/rules/lingxiao-frontend.en.mdc`](./.cursor/rules/lingxiao-frontend.en.mdc) | Cursor（英文）                                    | 复制到业务项目 `.cursor/rules/lingxiao-frontend.en.mdc`  |
| [`.github/copilot-instructions.md`](./.github/copilot-instructions.md)               | GitHub Copilot                                    | 复制到业务项目 `.github/copilot-instructions.md`         |
| [`.junie/guidelines.md`](./.junie/guidelines.md)                                     | JetBrains Junie                                   | 复制到业务项目 `.junie/guidelines.md`                    |

## 配合独立 Agent Skill 使用

如果所用 AI 工具支持 [Agent Skills 开放规范](https://agentskills.io/specification)（如 Codex、Antigravity、Claude Code 等），建议同时加载本仓 [`skills/modern-frontend-guidelines/`](../skills/modern-frontend-guidelines/SKILL.md) 独立 Skill 目录：

- **项目级短规则文件（`ai/*`）**：保持常驻上下文精炼，聚焦 Step-0 环境识别、核心红线、AI 高频反模式与交付验证口径；
- **按需加载的 Agent Skill（`skills/modern-frontend-guidelines/`）**：包含可完全离线运行的 `SKILL.md` 与按领域切分的 11 份 `references/*.md`，当任务涉及特定框架（React/Next.js、Vue/Nuxt、Angular、Svelte/SvelteKit）、安全编码、无障碍或测试契约时按需读取对应切片，避免单次塞入整本手册消耗上下文预算。

## 诚实边界说明

- 上述文件均为依据各工具公开约定编写的静态配置模板，本仓自动化脚本会校验模板存在性、非空与规则 ID 引用有效性，但**未在 Cursor、Claude Code、GitHub Copilot 或 JetBrains Junie 客户端内运行端到端提示词实测**。
- 业务项目接入后，请结合自身框架版本、设计体系与构建脚本微调命令，保留真实的 CI 门禁与人工代码评审。
