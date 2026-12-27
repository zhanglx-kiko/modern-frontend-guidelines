---
id: FE-GATE-001
titleZh: 自动化检查器映射必须由唯一事实源驱动并如实标注覆盖程度
titleEn: Drive automated checker mappings from the single source of truth with honest coverage labels
summaryEn: 'Derive automated linter and quality-gate checker mappings directly from the authoritative handbook metadata, forbid maintaining parallel unverified mapping tables, and honestly label coverage boundaries without equating tool configuration presence to full rule enforcement.'
level: 强制
chapter: '20'
domain: GATE
status: active
introducedIn: '0.1.0'
scope:
  hosts:
    - node
    - universal
  phases:
    - build
    - test
    - delivery
  languages:
    - any
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 规范手册唯一事实源（handbook/）向门禁矩阵、规则字典与夹具清单的确定性派生
    - 团队质量门禁覆盖率核算与自动化/人工评审分工边界声明
sources:
  - key: w3c-wai-test-evaluate
    basis: 'W3C WAI Evaluating Web Accessibility Overview 明确指出自动化评估工具只能检测部分可形式化判定的规则，无法替代人工评审与真实辅助技术验证，是“存在工具检查不等于整条规范已完整覆盖”的权威实证依据。'
    boundary: 'W3C WAI 文档聚焦无障碍评估局限；将检查器映射统一收口至唯一事实源（SSoT）、禁止平行映射表以及三档覆盖度枚举（full-for-scoped-condition / partial / manual-only）属于凌霄版工程治理强制要求。'
  - key: lx-engineering-policy
    basis: '凌霄版质量门禁治理强制条款：检查器键、配置文件路径、目标作用范围、覆盖度级别与人工评审点必须统一定义在唯一事实源中并确定性派生门禁矩阵，彻底消除文档承诺与真实拦截能力之间的脱节。'
    boundary: '本条约束映射唯一性与覆盖度披露的诚实性，不要求每条规范都强行拼凑静态检查器；无法由静态工具判定的强制规范应坦诚标注为 manual-only 或 partial。'
verification:
  methods:
    - unit
    - manual
  coverage: partial
  coverageSummary: 'tests/unit/handbook-validation.test.ts 自动验证规则 Frontmatter 中 verification 结构的完整性、static 方法必须具备 checker 与夹具、manual-only 禁止宣称 checker、以及由事实源派生 gate-matrix.md 与规则字典的零漂移一致性；coverage 定级与 coverageSummary 表述是否忠实反映工具真实静态边界仍需人工评审。'
  checkers: []
  fixtures: []
  tests:
    - tests/unit/handbook-validation.test.ts
  manualReviewPoints:
    - '核对门禁矩阵文档、夹具校验脚本与规则字典中的自动化映射均直接由 handbook/ 唯一事实源派生，仓库中不存在手工维护的第二套平行静态规则列表'
    - '核对每条启用静态检查器的规则均如实评定 full-for-scoped-condition 或 partial，未将仅覆盖局部语法/AST 模式的工具配置夸大为覆盖全部运行期或业务语义'
    - '核对所有 coverage 为 partial 或 manual-only 的规则均给出具体可执行的 manualReviewPoints，写清自动化漏检面及人工核查要点'
    - '核对工具基础预设附带启用的常规卫生规则未与正式手册映射条款混算入自动覆盖统计'
exceptions:
  allowed: false
  summary: '自动化检查器映射的唯一事实源原则与覆盖程度如实标注不设例外（allowed=false）；以下 conditions 不是豁免，而是唯一合规的如实标注方式。严禁虚标覆盖度或维护脱节的平行映射表。'
  conditions:
    - '非豁免的合规标注：允许尚无静态检查器或只能靠运行期测试与人工审查验证的强制条款如实标注为 manual-only 或 partial，但不得为追求“全自动覆盖率”而虚标静态映射或凑数声明无效检查器'
  approvalAndVerification: '通过 npm run verify:rules、npm run check:generated 与 tests/unit/handbook-validation.test.ts 持续检验事实源结构与派生产物零漂移，并由评审者复核 coverageSummary 与工具真实检测边界的一致性。'
relatedRules:
  - FE-GATE-002
  - FE-AGT-001
keywords:
  zh:
    - 唯一事实源
    - 检查器映射
    - 覆盖程度标注
    - 门禁矩阵
    - 禁止夸大覆盖
    - 人工评审边界
  en:
    - single source of truth
    - checker mapping
    - coverage honesty
    - gate matrix
    - no coverage overclaiming
    - manual review boundary
---

## 正文规定

1. **检查器映射必须由唯一事实源（SSoT）驱动**：
   - 每条规范对应的检查方法（`static` / `type` / `unit` / `browser` / `manual`）、工具名、规则键、配置文件引用（`configRef`）、关键选项、严重级别与目标路径范围（`targetScopes` / `targetPaths`）必须统一登记在权威规则元数据中；
   - 门禁覆盖矩阵（如 `generated/gate-matrix.md`）、机器可读规则字典（`generated/rules.json`）以及夹具防伪脚本读取的静态映射清单，均必须由该唯一事实源确定性派生，**严禁手工维护互相脱节的第二套映射表**。
2. **如实标注覆盖程度，严禁把“工具配置存在”等同于“整条规范已完整覆盖”**：
   - 覆盖程度必须如实区分为三档：
     - `full-for-scoped-condition`：仅当自动化检查器在条款限定的静态或形式化条件内可完整覆盖时使用；
     - `partial`：工具或测试仅覆盖部分语法/路径，其余运行时、业务语义或人工判断边界无法自动判定时必须标为 `partial`；
     - `manual-only`：当前完全依赖人工评审或证据核验时使用，且**严禁在 `manual-only` 下同时声明自动化 `checkers`**。
   - 必须在 `coverageSummary` 与正文“检查方式与覆盖边界”中如实说明工具**能拦什么**与**不能拦什么**。
3. **非全覆盖条款必须配套可执行的人工评审点**：
   - 凡 `coverage !== 'full-for-scoped-condition'` 或 `methods` 包含 `manual` 的规则，必须声明具体、可核对的 `manualReviewPoints`，明确告诉代码评审者自动化工具漏掉了哪些环节。
4. **严禁混淆正式映射规则与工具基础卫生规则**：
   - 工具预设中顺带启用的通用基础检查（如语法卫生规则）不得混算进正式规范条款的自动化映射计数中，防止虚增门禁覆盖率。

## 原因与典型错误后果

- **双份映射表漂移**：若 README、CI 文档、规则字典和校验脚本各自手写一份规则映射表，很快就会出现“文档写着 ESLint 已强制拦截，实际上配置文件改名或被删掉却无人发现”的信任崩塌；
- **夸大自动化覆盖率**：例如 `no-unsafe-finally` 无法静态识别清理函数在运行期抛出的异常，`@typescript-eslint/no-floating-promises` 无法判断空的 `.catch(() => {})` 是否真正恢复了业务异常，DOM 属性检查也无法替代真实读屏器测试。若把“配置里启用了某条规则”宣传为“100% 自动兜底、免人工评审”，会把高危逻辑缺陷直接放行至生产环境。

## 正例

```yaml
# 规则唯一事实源（handbook/rules/<domain>/<ID>.md）中的诚实覆盖声明示意
verification:
  methods:
    - static
    - unit
    - manual
  coverage: partial
  coverageSummary: 'typescript-eslint 静态拦截未处理的浮动 Promise（含 void 场景），但无法判断业务回调中的空 catch 是否合理或异步错误是否已向用户提供可恢复反馈，因此如实标为 partial 并配套人工评审点。targetPaths 仅列两个文件是路径受限的示例登记，实际作用域以 targetScopes 为准，路径受限本身须在 coverageSummary 中交代，不得让读者误以为已覆盖全部 app-ts。'
  checkers:
    - tool: typescript-eslint
      ruleKey: '@typescript-eslint/no-floating-promises'
      configRef: eslint.config.mjs
      optionsSummary: "'error'（含 void 场景；ignoreVoid/ignoreIIFE 取有效配置全量值）"
      severity: error
      requireTypeInfo: true
      targetScopes:
        - app-ts
        - unit-test-ts
      targetPaths:
        - examples/rule-explorer/src/controller.ts
        - tests/unit/contracts.test.ts
  fixtures:
    - fixtures/lint/compliant/fe-ts-001-handled-promises.ts
    - fixtures/lint/violations/fe-ts-001-floating-promises.ts
  tests:
    - scripts/verify-fixtures.mjs
  manualReviewPoints:
    - '确认 catch 分支真实记录错误并向界面提供恢复态，未用空 .catch(() => {}) 掩盖异常'
```

```ts
// 派生产物与校验脚本直接消费唯一事实源，禁止另建平行映射表
export interface DerivedCheckerMapping {
  readonly ruleId: string;
  readonly tool: string;
  readonly ruleKey: string;
  readonly configRef: string;
  readonly optionsSummary?: string;
  readonly severity: string;
  readonly requireTypeInfo?: boolean;
  readonly targetScopes: readonly string[];
  readonly targetPaths?: readonly string[];
  readonly fixtures: readonly string[];
  readonly coverage: 'full-for-scoped-condition' | 'partial' | 'manual-only';
}

// 派生时保留全部关键字段，禁止丢弃 configRef/optionsSummary/severity/targetScopes/fixtures 后再靠下游猜测——
// 丢了 optionsSummary，下游就不知道必需选项，与 FE-GATE-002 的选项探针衔接不上
export function extractCheckerMappings(
  rules: readonly {
    id: string;
    verification: {
      coverage: 'full-for-scoped-condition' | 'partial' | 'manual-only';
      fixtures: readonly string[];
      checkers: readonly {
        tool: string;
        ruleKey: string;
        configRef: string;
        optionsSummary?: string;
        severity: string;
        requireTypeInfo?: boolean;
        targetScopes: readonly string[];
        targetPaths?: readonly string[];
      }[];
    };
  }[]
): DerivedCheckerMapping[] {
  return rules.flatMap((rule) =>
    rule.verification.checkers.map((chk) => ({
      ruleId: rule.id,
      tool: chk.tool,
      ruleKey: chk.ruleKey,
      configRef: chk.configRef,
      optionsSummary: chk.optionsSummary,
      severity: chk.severity,
      requireTypeInfo: chk.requireTypeInfo,
      targetScopes: chk.targetScopes,
      targetPaths: chk.targetPaths,
      fixtures: rule.verification.fixtures,
      coverage: rule.verification.coverage
    }))
  );
}
```

## 反例

```ts
// 违规 1：在脚本中手工维护脱离唯一事实源的第二套硬编码映射表，极易与 handbook/ 漂移
const HARDCODED_GATE_RULES = [
  {
    id: 'FE-API-001',
    tool: 'ESLint',
    ruleKey: 'no-undef',
    coverage: 'full-for-scoped-condition'
  },
  {
    id: 'FE-A11Y-002',
    tool: 'Playwright',
    ruleKey: 'aria-live-attr',
    coverage: 'full-for-scoped-condition'
  }
];
```

```markdown
<!-- 违规 2：把局部配置存在夸大为整条规范已 100% 自动覆盖，并省略人工评审边界 -->

| 规则        | 检查工具             | 覆盖度                       | 人工评审     |
| :---------- | :------------------- | :--------------------------- | :----------- |
| FE-TS-001   | ESLint 已开启        | 100% 全自动覆盖              | 无需人工评审 |
| FE-A11Y-002 | 检查了 role="status" | 已通过全部 WCAG 2.2 读屏验收 | 无需人工评审 |
```

上述反例既脱离唯一事实源手写平行表，又把局部语法或 DOM 属性检查夸大为完整业务与读屏器覆盖，制造了危险的自动化盲区。

## 例外与不适用条件

- 本条关于检查器映射由唯一事实源驱动及如实标注覆盖度的要求**不设例外**。
- 允许暂未建设静态检查器的规则如实声明为 `manual-only`，或仅由单元/浏览器测试覆盖部分场景时如实声明为 `partial`；关键在于诚实对齐事实而非追求虚假的“100% 静态化”。

## 检查方式与覆盖边界

- **单元测试与源校验（`unit`）**：`tests/unit/handbook-validation.test.ts` 与 `scripts/lib/rule-validator.mjs` 强制检查 `static` 方法必须绑定非空 `checkers` 与 `fixtures`、`manual-only` 禁止声明 `checkers`、非全覆盖规则必须提供 `manualReviewPoints`，并校验派生矩阵与字典零漂移。
- **人工评审边界（`manual`）**：自动化结构校验无法判断某条规则是否把应为 `partial` 的静态工具误标为 `full-for-scoped-condition`，该语义准确性必须通过代码评审把关。
- **本条自身覆盖说明**：本条与 `FE-GATE-002` 标 `partial` 且 `checkers` 为空是合规的——其自动化证据来自单元测试（结构校验与负向篡改回归）而非静态检查器，`methods` 因此不含 `static`；`partial` 指仍有人工评审面，不是映射缺失。
