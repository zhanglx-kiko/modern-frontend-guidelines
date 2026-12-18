## 变更摘要

- 变更目标与对应 Issue / 规则 ID：
- 影响范围（`handbook/`、`scripts/`、`fixtures/`、`examples/`、`site/`、`skills/`、`ai/`、`editors/`、`docs/`）：

## 仓库维护检查清单（提交前逐项核对）

- [ ] **唯一事实源同步**：仅编辑 `handbook/`，未手改根目录中文手册、`generated/`、`skills/modern-frontend-guidelines/references/`、`site/guide/` 或 `site/en/rule-reference.md`；已执行 `npm run generate` 与只读 `npm run check:generated` 且零漂移。
- [ ] **一手来源核验**：新增或修订的正式条款均已核验真实官方来源并在 `handbook/sources.json` 如实登记 URL、定位章节、适用版本、核验日期与边界。
- [ ] **静态规则与正反例闭环**：若改动 `eslint.config.mjs`、`stylelint.config.mjs` 或 `tsconfig*.json`，已同步更新 `fixtures/lint/` 与 `manifest.json`，并通过 `npm run verify:fixtures`（含普通环境与 `CI=true`）。
- [ ] **文本与安全卫生**：全部改动文件为 UTF-8 无 BOM、LF 换行，未包含任何真实密钥、Token 或私有路径。
- [ ] **不规避门禁**：未通过关闭规则、降级为警告、扩大忽略范围、弱化断言、`--force`/`--legacy-peer-deps` 或吞掉退出码制造假通过。

## 真实本地验证结果（按 `FE-AGT-001` 分项填报）

| 验证命令                                    | 环境（普通 / `CI=true`） | 退出码 | 备注 / 通过数 |
| ------------------------------------------- | ------------------------ | ------ | ------------- |
| `npm run verify`                            | 普通                     |        |               |
| `CI=true npm run verify`                    | `CI=true`                |        |               |
| `npm run docs:build && npm run verify:docs` | 普通                     |        |               |
| `npm run verify:examples`                   | 普通                     |        |               |

## 未验证项与已知边界

（如实列出本次未执行的验证范围，例如未实测 Firefox/Safari、未实测真实读屏器、未在 VS Code/WebStorm 桌面 GUI 实测等。）
