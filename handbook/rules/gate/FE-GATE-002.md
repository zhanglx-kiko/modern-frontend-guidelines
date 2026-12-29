---
id: FE-GATE-002
titleZh: 质量门禁必须通过正反例夹具、有效配置探针与真实非零退出码防伪
titleEn: Prevent false-green quality gates with paired fixtures, effective config probes, and real non-zero exit codes
summaryEn: 'Verify static and CI quality gates using paired compliant/violation fixtures, effective-configuration probes against real production paths, and true non-zero exit codes on failures, forbidding rule downgrades, silent ignores, or exit-code swallowing.'
level: 强制
chapter: '20'
domain: GATE
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - node
    - universal
  phases:
    - build
    - test
    - delivery
  languages:
    - javascript
    - typescript
    - css
    - any
  frameworks: []
  metaFrameworks: []
  scenarios:
    - ESLint、typescript-eslint 与 Stylelint 规则配置维护及回归防伪
    - 本地统一验证命令（verify）与 CI 阻断流水线的真实失败传播治理
sources:
  - key: eslint-debug
    basis: 用实际文件路径核对最终生效的 ESLint 配置。
    boundary: 仍需用正反例验证具体规则和退出状态。
  - key: lx-engineering-policy
    basis: '凌霄版质量门禁防伪强制条款：质量门禁自身必须接受正反双向验证——同时验证成对正反例精确诊断、生产路径上的最终有效配置以及遇错返回真实非零退出码，杜绝配置失效或吞退出码制造的“假绿灯”。'
    boundary: '本条约束门禁真实性与防伪机制，不限定具体采用哪一版校验脚本封装，但要求所有阻断型检查具备负向验证与真实失败退出行为。'
  - key: eslint-no-unsafe-finally
    basis: '以 ESLint 10.17.0 的 no-unsafe-finally 官方文档与 AST 哨兵行为为例：静态规则对合法写法与违规写法具有明确诊断边界（如放行 finally 内局部函数 return、拦截逃出 finally 的控制流），必须依赖成对正反例与生产路径探针证明配置真实命中且无意外诊断。'
    boundary: 'eslint-no-unsafe-finally 仅作为本条门禁防伪机制的典型静态规则佐证实例，不代表本条仅适用于该单条 ESLint 规则。'
verification:
  methods:
    - unit
    - manual
  coverage: partial
  coverageSummary: 'tests/unit/handbook-validation.test.ts 通过独立子进程与副本篡改回归验证：降级规则为 warn、改坏关键选项、扩大 ignores 屏蔽生产路径、夹具多出意外诊断或缺失配置时，门禁均精准拦截并返回非零退出码；外部 CI 编排文件是否存在吞退出码写法仍需人工评审复核。'
  checkers: []
  fixtures: []
  tests:
    - tests/unit/handbook-validation.test.ts
  manualReviewPoints:
    - '核对每条纳入自动化静态门禁的规则均配有成对正例（零诊断）与反例（精确命中预期规则键、严重级别、命中次数且零额外意外诊断）夹具'
    - '核对默认生产配置在真实应用源码、脚本、测试与样式路径上的有效配置（Effective Config）已真实启用目标规则、严重级别与必需选项，未被后续预设覆盖或被 ignores 静默跳过'
    - '核对 package.json 脚本、验证入口与 CI 流水线中不存在 || true、滥用 continue-on-error: true 或静默吞异常后以退出码 0 结束的假通过写法'
    - '核对修复门禁报错时未通过关闭规则、将 error 降级为 warn、扩大忽略路径或删减断言来绕过检查'
exceptions:
  allowed: false
  summary: '质量门禁防伪与真实非零退出码红线不设例外（allowed=false）；以下 conditions 不是豁免，而是夹具目录的合规安置方式。禁止通过关闭规则、降级为警告、扩大忽略范围或吞退出码制造假通过。'
  conditions:
    - '非豁免的合规安置：教学反例夹具目录（如 fixtures/lint/violations/**）允许在日常 lint 命令中排除以避免污染正常开发反馈，但必须由专项防伪校验命令（如 verify:fixtures）强制执行并断言精确命中目标违规诊断'
  approvalAndVerification: '通过 npm run verify:fixtures 与 tests/unit/handbook-validation.test.ts 的负向篡改子进程回归验证门禁遇错必返非零退出码，并在每次调整工具配置或 CI 脚本时人工复核配置文件差异。'
relatedRules:
  - FE-GATE-003
  - FE-GATE-001
  - FE-TEST-002
  - FE-AGT-001
keywords:
  zh:
    - 质量门禁防伪
    - 正反例夹具
    - 有效配置探针
    - 非零退出码
    - 禁止假通过
    - 禁止降级忽略
  en:
    - quality gate anti-falsification
    - paired fixtures
    - effective config probe
    - non-zero exit code
    - no false green
    - no silent ignore
---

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

## 原因与典型错误后果

“失效却显示绿灯”的假质量门禁比没有门禁更具破坏性，因为它会给团队和审核者带来虚假安全感：

- Flat Config 中一条写错的 `files` 模式或过于宽泛的 `ignores`（如误忽略 `examples/**` 或 `src/**`），会让 `npm run lint` 在 0.2 秒内零报错退出，实际上一行生产代码都没检查；
- 后挂载的第三方推荐配置把原本严格设为 `error` 的规则静默改回 `warn` 或把关键选项还原为松散默认值，导致违规代码毫无阻拦地合入主干；
- CI 命令末尾随手写上 `|| true` 或脚本内部 `catch` 住异常却忘记设置 `process.exitCode = 1`，导致所有检查形同虚设。

## 正例

```js
// 正例：生产路径有效配置核验 + 正反例精确诊断断言 + 遇错必返真实非零退出码
// 本例布局：日常 lint 配置排除 fixtures/lint/violations/**，专项校验用同一配置的
// includeViolations 变体（本仓 eslint.config.mjs 导出的 createEslintConfig）检验违规夹具；
// 未采用此布局的项目可直接用日常配置 lint 违规夹具，并删去下文「日常配置应忽略」一段。
// 本例只演示 ESLint 单条生产路径的探针切片：实际须对源码/脚本/测试/样式各取代表路径重复
// 有效配置探针，类型服务启用与 Stylelint 有效配置另行核验，不能只查一条路径就宣称全覆盖。
import { ESLint } from 'eslint';
import { isDeepStrictEqual } from 'node:util';
import { createEslintConfig } from './eslint.config.mjs';

export async function runAntiFalsificationGate(
  targetProdFile,
  compliantFixtureFile,
  violationFixtureFile,
  expected
) {
  // expected 由夹具登记表给出：{ ruleId, severity, count, lines, requiredOptions }，禁止只断言命中数大于零；
  // severity 须登记为数字 2（messages.severity 是数字，登记 'error' 精确比对必失败），
  // requiredOptions 须按有效配置的完整形态登记（含工具规范化补齐的默认选项），只写一部分会误报
  const prodEslint = new ESLint({
    overrideConfigFile: true,
    overrideConfig: createEslintConfig()
  });
  const fixtureEslint = new ESLint({
    overrideConfigFile: true,
    overrideConfig: createEslintConfig({ includeViolations: true })
  });
  const failures = [];
  if (expected.count !== expected.lines.length) {
    failures.push(
      `Registry inconsistency: count ${expected.count} != lines.length ${expected.lines.length}`
    );
  }

  // 1. 验证生产路径未被忽略，且目标规则最终生效级别仍为 error (2)
  if (await prodEslint.isPathIgnored(targetProdFile)) {
    failures.push(`Production path unexpectedly ignored: ${targetProdFile}`);
  } else {
    const config = await prodEslint.calculateConfigForFile(targetProdFile);
    const ruleEntry = config?.rules?.[expected.ruleId];
    const severity = Array.isArray(ruleEntry) ? ruleEntry[0] : ruleEntry;
    if (severity !== 2 && severity !== 'error') {
      failures.push(
        `Expected ${expected.ruleId} to be error on ${targetProdFile}, got ${String(severity)}`
      );
    }
    // 必需选项探针：有效配置中的选项必须与登记值精确相等，未被后续配置块覆盖
    const effectiveOptions = Array.isArray(ruleEntry) ? ruleEntry.slice(1) : [];
    if (!isDeepStrictEqual(effectiveOptions, expected.requiredOptions)) {
      failures.push(
        `Expected ${expected.ruleId} options ${JSON.stringify(expected.requiredOptions)} on ${targetProdFile}, got ${JSON.stringify(effectiveOptions)}`
      );
    }
  }

  // 2. 合规正例夹具必须零诊断，且不得因被忽略而看似零诊断（用日常配置检验）
  if (await prodEslint.isPathIgnored(compliantFixtureFile)) {
    failures.push(`Compliant fixture unexpectedly ignored: ${compliantFixtureFile}`);
  } else {
    const okResults = await prodEslint.lintFiles([compliantFixtureFile]);
    const okMessages = okResults.flatMap((r) => r.messages);
    if (okMessages.length !== 0) {
      failures.push(
        `Compliant fixture must have zero diagnostics, got ${JSON.stringify(okMessages)}`
      );
    }
  }

  // 3. 违规夹具安置两段断言：日常配置应忽略它（不污染日常 lint），专项配置不得忽略它。
  //    用日常配置直接 lint 违规夹具必然被判 ignored——那不是门禁失效，而是用错了配置。
  if (!(await prodEslint.isPathIgnored(violationFixtureFile))) {
    failures.push(
      `Violation fixture not excluded from everyday lint config: ${violationFixtureFile}`
    );
  }
  // 4. 反例夹具精确断言（专项配置）：规则键、级别、命中次数与行号全部相等，且无解析错误/意外诊断。
  //    专项配置下夹具仍被 ignores 排除时 lintFiles 返回空结果或带 ignored 标记，必须判失败而非放行。
  if (await fixtureEslint.isPathIgnored(violationFixtureFile)) {
    failures.push(
      `Violation fixture unexpectedly ignored by fixture config: ${violationFixtureFile}`
    );
  } else {
    const results = await fixtureEslint.lintFiles([violationFixtureFile]);
    const messages = results.flatMap((r) => r.messages);
    const actual = messages.map((m) => ({ ruleId: m.ruleId, severity: m.severity, line: m.line }));
    const wanted = expected.lines.map((line) => ({
      ruleId: expected.ruleId,
      severity: expected.severity,
      line
    }));
    if (actual.length !== expected.count || JSON.stringify(actual) !== JSON.stringify(wanted)) {
      failures.push(
        `Violation fixture diagnostic mismatch on ${violationFixtureFile}: expected ${JSON.stringify(wanted)}, got ${JSON.stringify(actual)}`
      );
    }
  }

  if (failures.length > 0) {
    for (const item of failures) console.error(item);
    process.exitCode = 1;
  }
}
```

## 反例

```json
{
  "scripts": {
    "lint": "eslint . || true",
    "verify": "npm run lint && echo 'All quality gates passed!'"
  }
}
```

```js
// 违规：把生产源码目录加入 ignores 或将强制规则降级为 warn 换取 CI 绿灯
export default [
  {
    ignores: ['dist/**', 'examples/**', 'src/**']
  },
  {
    rules: {
      'no-unsafe-finally': 'warn',
      '@typescript-eslint/no-floating-promises': 'off'
    }
  }
];
```

上述反例通过 `|| true` 吞掉非零退出码、把真实业务源码加入忽略列表并将强制检查降级或关闭，制造了完全失去防护能力的假绿灯门禁。

## 例外与不适用条件

- 本条关于门禁防伪、禁止降级绕过与保持真实非零退出码的要求**不设例外**。
- 存放故意违法代码用于教学与测试的 `fixtures/lint/violations/**` 目录，可以在日常开发 `lint` 中被排除以免阻断正常开发，但前提是必须由独立且纳入主门禁的专项脚本（如 `npm run verify:fixtures`）强制检验其精确命中预期诊断。

## 检查方式与覆盖边界

同一份有效副本先通过，再单独改动一个生成文件，确认只读检查非零退出、报告目标路径且没有悄悄重写文件。恢复该副本后再次通过。

- **单元测试与负向篡改子进程回归（`unit`）**：`tests/unit/handbook-validation.test.ts` 通过复制仓库至临时目录并主动注入降级 `warn`、篡改选项、扩大 `ignores` 与多余意外诊断等篡改用例，在独立子进程执行 `scripts/verify-fixtures.mjs` 断言其必须以非零退出码失败；同时 `scripts/verify-fixtures.mjs` 覆盖本仓已登记的全部静态规则。
- **人工评审边界（`manual`）**：GitHub Actions 等远端 CI 工作流文件在本地离线环境中尚未实际触发运行，其步骤是否暗含 `continue-on-error: true`、`|| true` 或遗漏关键门禁命令，仍需结合代码评审与远端实际执行日志核对。
