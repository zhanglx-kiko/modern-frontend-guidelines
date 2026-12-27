---
title: AI 开发与审核任务
description: 从接手项目到独立审核、整改和交付，按任务复制提示词，按技术栈选择离线规则。
---

# AI 开发与审核任务

直接[选一段提示词](#按任务选提示词)，填好项目路径、验收条件和授权范围即可开始。阅读和使用这些文字无需安装扩展或手册工具链。另见 [English](./en/ai.md)、[开发清单](./scenarios.md#development)和[审核清单](./scenarios.md#review)。

## 试一次只读审核

以[列表筛选](./scenarios.md#search)为例，先写预期，再让 AI 从页面追到请求与渲染。可以把下段交给审核者。

> 只读审核订单搜索。先发出甲查询，再发出乙查询。让乙先成功，甲随后失败。检查结果、加载标记和错误提示是否都属于乙。列出代码位置、实际请求完成顺序、页面结果和复验条件。若环境无法控制响应顺序，说明还能核对什么，哪些分支仍缺证。

按 [FE-ASYNC-001](./guide/ch12.md#fe-async-001) 检查过期响应。再让甲先结束、乙仍在加载，查甲是否提前关掉乙的加载提示。按 [FE-AGT-001](./guide/ch19.md#fe-agt-001) 分列静态结论与实测结果。[Rule Explorer](./examples.md) 的详情请求可用于练习乱序验证，列表搜索本身在本地完成。

## 长期使用与离线查卡

- **常驻指引**可从 `ai/` 中选择一份，合并到业务项目已有指令。通用中文或英文用 `AGENTS.md`、`AGENTS.en.md` 二选一，Claude Code 用 `CLAUDE.md`。Cursor 选 `.cursor/rules/` 中对应语言的一份并核对匹配范围，Copilot 用 `.github/copilot-instructions.md`，Junie 用 `.junie/guidelines.md`。确认目标工具实际读到的内容。手册根目录的维护指令只适用于本仓。
- **离线阅读**可复制整个 `skills/modern-frontend-guidelines/`，保留 `SKILL.md`、`workflows.md`、`agents/`、`scripts/`、`rules/` 和 `references/`。从 `SKILL.md` 核对锁文件、框架版本和渲染模式，已知编号时直接打开 `rules/<ID>.md`。未自动加载时直接打开 Markdown 或提供实际路径。
- **查规则卡**。请求乱序先读 `rules/FE-ASYNC-001.md`，设计测试再读 `rules/FE-TEST-001.md`。只取字典命中行，或在离线包中执行 `node scripts/lookup.mjs AbortController`，禁止整读索引。按影响选择 T0–T3，需要例外或证据时只查对应条款。

<!-- @include: ../skills/modern-frontend-guidelines/workflows.md#zh -->
