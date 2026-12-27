# 规范体系、规则编写与治理指南

本文说明《现代前端开发手册（凌霄版）》（Modern Frontend Guidelines）的规则编写格式、编号生命周期、三级约束、多维作用域裁决、例外治理以及唯一事实源（SSoT）与派生产物的同步关系。

---

## 1. 唯一事实源（SSoT）与派生产物关系

本仓库以 `handbook/` 目录作为全部正式规范的唯一事实源，禁止直接手工修改自动生成的派生文件：

| 类别                                    | 路径                                                                         | 职责与交付属性                                                                                               |
| :-------------------------------------- | :--------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------- |
| **唯一事实源**                          | `handbook/chapters.json`                                                     | 二十章总体目录、受控领域注册表（`domains`）、手册版本号与已退役规则编号清单（`retiredIds`）                  |
| **唯一事实源**                          | `handbook/sources.json`                                                      | 全部被正式规则引用的来源登记表（按 `STANDARD` / `FRAMEWORK` / `OFFICIAL` / `INDUSTRY` / `TOOL` / `LX` 分类） |
| **唯一事实源**                          | `handbook/rules/<domain>/FE-XXX-NNN.md`                                      | 单条正式规则的 YAML Frontmatter 结构化元数据与规范正文（元数据与正文不重复维护同一定义）                     |
| **英文译文源**                          | `handbook/rules-en/<domain>/FE-XXX-NNN.md`                                   | 与中文同目录层级、同领域、同编号，每条一份。规则含义以中文为准。                                             |
| **结构契约**                            | `schemas/*.schema.json`                                                      | 由 Ajv 8 校验的章节、来源、规则元数据及派生索引/详情 JSON Schema                                             |
| **正式派生产物（纳入交付）**            | `现代前端开发手册（凌霄版）.md`                                              | 根目录完整中文手册，由 `npm run generate` 确定性生成                                                         |
| **正式派生产物（纳入交付）**            | `generated/rules.json`                                                       | 机器可读全量规则字典（合法 JSON，含 `generatedBy` 标识）                                                     |
| **正式派生产物（纳入交付）**            | [`generated/handbook.en.md`](../generated/handbook.en.md)                    | 英文全文，按章节汇编各条译文                                                                                 |
| **正式派生产物（纳入交付）**            | `generated/rule-reference.en.md`                                             | 人工编写英文摘要生成的英文规则速查索引（**非完整英文手册**）                                                 |
| **正式派生产物（纳入交付）**            | `generated/gate-matrix.md`                                                   | 可阅读的自动化检查器与人工评审覆盖边界映射表                                                                 |
| **正式派生产物（纳入交付）**            | `generated/explorer/index.json` 与 `generated/explorer/rules/<ID>.json`      | 供 `examples/rule-explorer` 按需同源读取的检索索引与单条详情 JSON                                            |
| **构建与临时产物（`.gitignore` 忽略）** | `dist/`、`node_modules/`、`test-results/`、`playwright-report/`、`coverage/` | 本地构建、依赖及浏览器测试过程产物，不纳入正式交付                                                           |

英文源文件不重复填写元数据。每篇依次写六个非空二级标题及正文，标题为 `Requirements`、`Rationale and typical failure consequences`、`Positive example`、`Negative example`、`Exceptions and non-applicability`、`Verification and coverage boundaries`。代码示例保留中文版的字符串、模板、可见文本和无障碍名称，连标点也保持一致。注释写英文，界面文案的英文释义放在相邻段落中。修改示例时一并检查依赖文案的选择器和断言。

- 生成脚本 `npm run generate` 严格按章节与规则 ID 稳定排序，不写入当前时间戳，重复执行保证字节完全一致。
- 检查命令 `npm run check:generated` 采用**只读模式（no-write）**直接全量比对磁盘实际文件与完整预期产物集合（涵盖缺失、内容漂移、UTF-8 BOM 及 `generated/` 下的多余过期文件），绝不先覆写磁盘再宣称一致，也不依赖 `git diff` 判定同步。

---

## 2. 规则 ID 生命周期

1. **命名格式**：统一为 `FE-<领域代码>-<三位编号>`，正则约束 `^FE-[A-Z][A-Z0-9]{1,11}-[0-9]{3}$`，同一领域内从 `001` 递增。
2. **受控领域注册与章节归属**：`<领域代码>` 必须在 `handbook/chapters.json` 的 `domains` 中预先登记，并与文件路径 `handbook/rules/<domain-lowercase>/<ID>.md` 保持一致；每条规则的 `chapter` 默认必须匹配所属领域的 `defaultChapter`，仅当该领域显式登记了 `allowedChapters` 跨章白名单时才允许归属对应跨章，禁止任意错章映射。
3. **章节独立演进**：规则 ID 一旦分配即成为永久锚点，不因章节编号调整或章节拆分而重新编号。
4. **新增、修订、废弃、替换与退役**：
   - **新增**：先确认目标领域与章节，分配该领域尚未使用的下一三位编号，补齐来源、正反例、覆盖说明与验证测试。
   - **修订**：澄清措辞或补充边界不改变规则核心意图时保持原 ID；如约束等级或核心要求发生破坏性变更，应评估是否通过新规则替代。
   - **废弃与替换**：将原规则 `status` 设为 `deprecated` 或 `replaced`（`replaced` 时必填 `replacedBy` 指向有效新 ID）。
   - **退役禁复用**：彻底移除规则文件时，原 ID 必须登记入 `handbook/chapters.json` 的 `retiredIds`，校验器永久拒绝任何规则复用已退役编号。

---

## 3. 三级约束与检查覆盖分离

| 约束等级     | 英文映射      | 工程含义                                                             |
| :----------- | :------------ | :------------------------------------------------------------------- |
| **【强制】** | `Mandatory`   | 在适用作用域内必须遵守；仅允许符合条款明示例外或经正式评审记录的偏离 |
| **【推荐】** | `Recommended` | 新增代码默认采用；有充分业务或技术依据时允许合理偏离并说明原因       |
| **【参考】** | `Reference`   | 场景化可选技术实践，**不得默认配置为强制阻断门禁**                   |

**约束等级与工具检查能力严格分离**：

- 验证方式区分为 `static`、`type`、`unit`、`browser`、`manual` 五类。
- 检查覆盖程度区分为：
  - `full-for-scoped-condition`：在条款限定的静态或形式化条件内完整自动覆盖；
  - `partial`：仅自动覆盖部分条件，其余边界需测试或人工评审补充；
  - `manual-only`：无法通过静态检查器判定，完全依赖人工评审或核验交付证据。
- 没有静态检查器不降低【强制】条款的约束力；工具配置文件中启用了某条规则，也不等同于整条手册条款已被完整自动覆盖。

---

## 4. 多维作用域与冲突裁决

每条规则在 Frontmatter 的 `scope` 中通过多维字段界定适用范围：`hosts`（宿主环境）、`phases`（构建/SSR/水合/客户端运行/测试/交付阶段）、`languages`、`languageVersion`、`browserBaseline`、`frameworks`、`metaFrameworks` 与 `scenarios`。

冲突裁决遵循以下十条原则：

1. 先按各维度确定候选规则是否适用于当前代码上下文。
2. **跨维度取交集**：规则声明的所有维度必须同时满足才适用。
3. **同维度取并集**：同一维度列表中的多个值满足任一即命中（例如 `languages: [javascript, typescript]`）。
4. **未声明维度不额外限制**：例如 `frameworks: []` 表示不限定特定组件框架。
5. **未知环境保守判定**：无法确定目标运行或浏览器版本时，不得自动假定为最高版本。
6. **包含关系优先具体**：若作用域 A 严格包含于作用域 B，允许在 A 内采用更具体的专门条款。
7. **交叉不可比不擅自裁决**：若两条规则的作用域部分交叉且互不包含，不得自行臆断优先级，必须通过明确例外条款或人工架构评审裁决。
8. **安全、正确性与基础可访问性优先**：框架特殊习惯不能随意覆盖前端安全、数据契约正确性、过期状态防护或基础可访问性红线。
9. **框架实际契约优先于风格偏好**：一般代码风格建议不得覆盖目标框架的真实运行契约。
10. **例外可追溯**：所有例外须在条款或项目评审记录中写明来源、适用条件和验证方式。

---

## 5. 来源分类与真实性要求

`handbook/sources.json` 支持六类来源标识：

- `STANDARD`：W3C、WHATWG、ECMA 等开放技术标准。
- `FRAMEWORK`：React、Vue、Angular、Svelte、Next.js、Nuxt、SvelteKit 等框架官方文档。
- `OFFICIAL`：TypeScript、WAI-ARIA APG、Node.js、npm、Baseline 等官方技术文档。
- `INDUSTRY`：Google、Airbnb、Alibaba 等业界公开风格指南（**严禁将其冒充为语言或浏览器标准**）。
- `TOOL`：ESLint、typescript-eslint、Stylelint、Prettier、Vite、Vitest、Playwright 等工具官方文档。
- `LX`：凌霄版自主制定的工程治理判断（`url` 固定为 `null`，**严禁伪造外部官方来源**）。

每条实际引用的外部来源均记录名称、官方 URL、具体章节定位、适用版本、实际核验日期以及采用依据与边界。常规离线校验（`npm run verify:rules` 与 `npm run verify:repo`）验证来源键引用完整、URL 结构合法及本地文件和锚点有效，不要求在离线 CI 中实时访问全部外部网站。需要联网复核时单独运行 `npm run verify:sources:online -- --json=target/source-online-verification.json`。该命令以低并发 GET 逐条检查非 `LX` 来源，对网络错误、403、408、425、429 和 5xx 最多重试三次，并记录最终状态与尝试次数。它只证明网络层可达，不替代 Chrome 内容可读性核验，也不并入默认离线门禁。

## 兼容性承诺（1.0.0 起）

- 规则 ID 只增不改名；废弃先标记 deprecated 并保留至少一个大版本，retiredIds 登记永久禁复用。
- 强制等级上调、条款语义收紧、删除例外属于大版本变更；措辞澄清与新增推荐规则属于小版本；勘误属于补丁版。
- Skill 目录结构、lookup.mjs 命令行接口（查询与 --spec）、规则卡路径保持兼容；破坏性变更升大版本并给迁移说明。
- 中英文语义冲突以中文为准；英文速查标注对应中文版本。
- 版本号以 handbook/chapters.json 的 handbookVersion 为单一事实源，校验脚本检查全仓一致。
