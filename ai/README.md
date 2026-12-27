# 把前端指引带进业务项目

**一次任务**可以直接复制[中英文任务提示词](../skills/modern-frontend-guidelines/workflows.md)的一段，填入实际入口、验收条件和授权范围。**长期协作**选下表一份模板合并到现有文件，保留团队约束。不需要安装扩展，也不需要搬入手册仓的工具链。仓库根目录的 `AGENTS.md` 只约束手册自身维护。

| 模板                                                                                                        | 业务项目中的位置                                               |
| ----------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| [通用中文](./AGENTS.md) 或 [English](./AGENTS.en.md)，供 Codex、Antigravity 等选用                          | `AGENTS.md`                                                    |
| [Claude Code](./CLAUDE.md)                                                                                  | `CLAUDE.md`                                                    |
| [Cursor 中文](./.cursor/rules/lingxiao-frontend.mdc) 或 [English](./.cursor/rules/lingxiao-frontend.en.mdc) | 保留所选文件名及 `.cursor/rules/` 路径，按项目源文件核对 globs |
| [GitHub Copilot](./.github/copilot-instructions.md)                                                         | `.github/copilot-instructions.md`                              |
| [JetBrains Junie](./.junie/guidelines.md)                                                                   | `.junie/guidelines.md`                                         |

## 带走完整的离线规则

将 `skills/modern-frontend-guidelines/` 整个目录复制到允许读取的位置。保留 [SKILL.md](../skills/modern-frontend-guidelines/SKILL.md)、`agents/`、`workflows.md`、`scripts/`、`rules/` 和 `references/` 的相对结构。按任务信号先开 `rules/FE-*.md` 单条卡；只在需要正反例、例外或依据时提取切片内对应条款。不要整读字典或 JSON 路由器，只检索命中行或用脚本筛选 JSON 记录。将模板中的 `<SKILL_DIR>` 换为实际目录。可在该目录运行 `node scripts/lookup.mjs setInterval`，最多显示六条匹配。即使宿主不自动加载，也可以直接打开 Markdown 或在指令中给出实际路径。

> 只读审核订单列表切换筛选后的乱序问题。读取我提供的 modern-frontend-guidelines/SKILL.md，先核实子包的版本和渲染方式。依据接口契约写出预期，按完成顺序核对数据、加载状态与错误提示，给出定位和关闭条件。不能运行时标明缺证。

只搜 [11 门禁字典](../skills/modern-frontend-guidelines/references/11-gate-dictionary.md) 中的 `FE-ASYNC-001` 命中行，先读对应单条卡。若需要测试设计依据，再读 `FE-TEST-001` 卡片，必要时仅提取对应原条款。先后发起甲、乙两次查询，让乙先成功、甲后失败。乙的结果应继续显示，过期错误不得覆盖当前界面。仅凭静态检查不能断言浏览器行为已经通过。

## 接入后确认

核对宿主实际读取的文件和作用范围，再用上面的只读任务试跑。检查它能否指出真实入口、版本依据、所选规则、未验证项并保留工作区。模板可单独使用，缺少规则卡或切片时明确指出，不能编造条款。模板检查覆盖文件、部分元数据、引用和跨模板一致性。各客户端的自动加载与最终执行效果仍需在目标环境验证。
