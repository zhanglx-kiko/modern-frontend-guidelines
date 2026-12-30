# FE-GATE-002 · Prevent false-green quality gates with paired fixtures, effective config probes, and real non-zero exit codes

**执行摘要** 质量门禁必须通过正反例夹具、有效配置探针与真实非零退出码防伪。

> v1.0.1 · 【强制】 · Verify static and CI quality gates using paired compliant/violation fixtures, effective-configuration probes against real production paths, and true non-zero exit codes on failures, forbidding rule downgrades, silent ignores, or exit-code swallowing.

**适用** 宿主 node/universal；阶段 build/test/delivery；语言 javascript/typescript/css/any

**场景信号** ESLint、typescript-eslint 与 Stylelint 规则配置维护及回归防伪；本地统一验证命令（verify）与 CI 阻断流水线的真实失败传播治理

## 正文规定

1. **以成对正反例夹具验证规则精确生效**：
   - 每条纳入自动化静态门禁的正式规则，必须同步维护成对的**合规正例**与**违规反例**夹具：
     - 合规正例必须通过校验且**零诊断**（不得因路径被忽略而“看似零诊断”）；
     - 违规反例必须**精确命中**目标规则键、预期严重级别与预期命中次数/行号，且不得伴随解析错误或其他意外诊断。
2. **核验生产路径上的最终有效配置与探针行为**：
   - 仅证明夹具目录能报错远远不够；门禁防伪校验必须检查默认生产配置在真实应用源码、脚本、测试与样式路径上的最终生效配置（例如通过 ESLint `calculateConfigForFile` / Stylelint 有效配置与内存探针），确认目标规则未被后续配置块降级为 `warn`/`off`、必需选项（如 `ignoreVoid: false`）未被覆盖、类型服务确实启用且生产路径未被 `ignores` 误排除。
3. **严格传播真实非零退出码**：
   - 任何本地验证脚本、子进程校验器或 CI 质量门禁步骤在检测到规则漂移、配置损坏、测试失败或格式不符时，必须以非零状态码（如 `process.exitCode = 1`）真实失败退出；
   - **严禁使用 `|| true`、在阻断任务上设置 `continue-on-error: true`、空 `catch {}` 或丢弃子进程非零退出码来制造“假绿灯”**。
4. **禁止靠削弱门禁换取通过**：
   - 遇到门禁报错时，必须定位并修复源码或配置根因；**严禁通过关闭规则、把 `error` 降级为 `warn`、扩大 `ignores` 忽略真实源码目录或削弱校验断言来让流水线“变绿”**。

**防止删除检查对象后出现假绿。** 退出某类交付物时，仅撤销对应的检查。用仍在支持的模板做对照，分别令其缺失、空白、引用未知编号或被版本控制忽略。每种情况都应由正式命令明确报告对应原因。

## 验证方法

单元测试 + 人工评审 · 部分自动覆盖（需辅以测试/人工评审）

- 核对每条纳入自动化静态门禁的规则均配有成对正例（零诊断）与反例（精确命中预期规则键、严重级别、命中次数且零额外意外诊断）夹具
- 核对默认生产配置在真实应用源码、脚本、测试与样式路径上的有效配置（Effective Config）已真实启用目标规则、严重级别与必需选项，未被后续预设覆盖或被 ignores 静默跳过
- 核对 package.json 脚本、验证入口与 CI 流水线中不存在 || true、滥用 continue-on-error: true 或静默吞异常后以退出码 0 结束的假通过写法

**例外** 质量门禁防伪与真实非零退出码红线不设例外（allowed=false）；以下 conditions 不是豁免，而是夹具目录的合规安置方式。禁止通过关闭规则、降级为警告、扩大忽略范围或吞退出码制造假通过。

**关联规则** [FE-GATE-003](./FE-GATE-003.md)、[FE-GATE-001](./FE-GATE-001.md)、[FE-TEST-002](./FE-TEST-002.md)、[FE-AGT-001](./FE-AGT-001.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-GATE-002 原条款](../references/10-testing-ai-gates.md#fe-gate-002)，读到下一条规则前停止。
