---
id: FE-GEN-002
titleZh: 保持语义化命名、收敛魔法常量与分支嵌套，注释说明意图与边界
titleEn: Maintain semantic naming, named constants, shallow branching, and intent-focused comments
summaryEn: Use domain-clear names, extract unexplained magic constants, flatten deep conditional nesting with guard clauses, and write comments explaining intent, invariants, and boundaries rather than restating code syntax.
level: 推荐
chapter: '01'
domain: GEN
status: active
introducedIn: '0.1.0'
scope:
  hosts:
    - browser
    - node
    - worker
    - universal
  phases:
    - authoring
    - test
  languages:
    - javascript
    - typescript
    - html
    - css
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 业务逻辑编排、状态转换与公共工具模块编写
    - 团队长期维护与 AI 智能体协同生成代码评审
sources:
  - key: google-ts-styleguide
    basis: 'Google TypeScript Style Guide（INDUSTRY 业界风格参考）在命名、注释与导出边界章节提出使用清晰可读的业务标识符、避免晦涩缩写，并让注释侧重解释代码未能直接表达的设计背景与边界约定。'
    boundary: '该指南属于企业级 INDUSTRY 风格参考，绝非 ECMAScript 或 TypeScript 语言标准；本手册仅吸收其提升可读性与维护性的通用工程实践，不照搬其特定内部工具链约束。'
  - key: lx-engineering-policy
    basis: '凌霄版将“收敛魔法常量、用卫语句降低嵌套层级、注释解释意图与约束而非复述语法”作为【推荐】级通用可读性实践，兼顾人类维护者与 AI Agent 对代码边界的准确理解。'
    boundary: '本条属于【推荐】级风格与可维护性指导，不得机械化为“禁止一切字面量数字”或“强制每行写注释”等教条规则。'
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: '命名语义准确度、常量抽象是否适度以及注释是否真实解释设计意图无法通过静态 linter 可靠判定，须由代码评审结合上下文把关。'
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 核对布尔值、函数与领域类型命名是否直接表达业务含义与单位，避免无意义缩写（如 data2、flag、tmp）
    - 核对重复出现或承载业务/协议阈值的字面量（超时毫秒数、字节上限、状态码）是否已收敛为带单位后缀的具名常量
    - 核对存在多层嵌套 if/else 的函数是否可通过卫语句（早返回）或拆分子函数降低认知负担
    - 核对注释是否说明“为什么这样做”与关键边界条件，而非机械翻译代码语法或残留已过时的注释
exceptions:
  allowed: true
  summary: '不要求为显而易见的数学基数、数组下标或外部既定协议字段强行包装无意义常量或冗余长名，保持可读性收益大于抽象成本。'
  conditions:
    - '常见下标与算术常量（如数组首元素 0、步长 1、百分比基数 100、二分除数 2）及测试断言夹具字面量无须机械抽取为常量'
    - '对接外部接口协议、标准数学/图形算法中的惯用符号（如坐标 x/y、二维循环索引 i/j）可保留行业通行命名'
    - '短小且类型自明的单行回调参数（如 rules.map((r) => r.id)）在局部上下文清晰时不必强行扩写冗长名称'
  approvalAndVerification: '代码评审中以“不依赖上下文猜测即可理解意图与边界”为准绳，发现过时注释或难以追踪的深层嵌套时要求同步精简。'
relatedRules:
  - FE-GEN-001
  - FE-ARCH-001
  - FE-GEN-003
  - FE-GEN-004
keywords:
  zh:
    - 语义化命名
    - 魔法常量
    - 卫语句
    - 嵌套复杂度
    - 意图注释
    - 可读性
  en:
    - semantic naming
    - magic constants
    - guard clause
    - nesting depth
    - intent comments
    - maintainability
---

## 正文规定

1. **语义化命名**：
   - 标识符应直接反映业务概念、行为意图与必要计量单位：布尔变量与谓词优先采用 `is*`、`has*`、`can*`、`should*` 等肯定表达（避免双重否定如 `!isNotDisabled`）；函数名使用动词短语表达主动作；带时间、体积或数量单位的变量与常量附带单位后缀（如 `timeoutMs`、`maxPayloadBytes`）。
   - 避免在非局部微型作用域中使用晦涩缩写或无信息量占位名（如 `info2`、`flag`、`tempObj`、`handleClick2`）。
2. **收敛魔法常量**：
   - 对承载业务规则、协议约束、防抖/超时阈值或跨处复用的原始数字与字符串字面量，提取为具名常量（集中定义于模块顶部或领域常量模块），使修改点唯一且意图自明。
3. **控制分支嵌套与函数职责**：
   - 在前置校验、权限拦截与边界退化场景优先使用**卫语句（早返回 / `continue`）**，将核心主流程保持在低缩进层级；当单个分支混合多个不相关职责时提取具名纯辅助函数。
4. **注释说明意图、不变量与边界，而非复述代码**：
   - 优先通过清晰的命名与结构实现自解释；当代码包含非显而易见的平台差异、并发时序不变量、安全边界、性能权衡或特意保留的兼容行为时，使用简短注释说明**为什么（Why）**以及**前提/边界**。
   - 重构逻辑时必须同步更新或删除失效注释，严禁保留与实现相矛盾的注释。

**区分展示值和协议单位。** 同样写“5 MB”，产品可能指 5,000,000 字节，也可能指 5 × 1024² 字节。先核对服务端上限，再统一常量、提示、边界样本。

## 原因与典型错误后果

前端代码往往同时面对多人迭代、跨端调试与 AI Coding Agent 检索修改。晦涩的命名、散落各处的魔法数字与多层金字塔嵌套会显著拉高理解与变更风险：

- **魔法值漂移**：同一套 `15000` 超时阈值或 `'pending_review'` 状态字面量复制粘贴在 5 个文件中，需求变更漏改一处即导致静默行为不一致；
- **条件分支失控**：4–5 层嵌套 `if / else` 伴随中间变量反复改写，评审者和 AI 均难以确认所有路径是否覆盖了清理与返回值边界；
- **噪音注释与失真注释**：诸如 `// 把 count 加 1` 的复述型注释毫无信息增量，而需求修改后未同步更新的过期注释会直接误导后续维护者做出错误改动。

## 正例

```ts
const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(['application/pdf', 'image/png', 'image/jpeg']);

export interface UploadCandidate {
  readonly fileName: string;
  readonly mimeType: string;
  readonly sizeBytes: number;
  readonly isVirusScanPending: boolean;
}

export type ValidationOutcome =
  { readonly ok: true } | { readonly ok: false; readonly reason: string };

export function validateAttachmentCandidate(candidate: UploadCandidate | null): ValidationOutcome {
  if (candidate === null) {
    return { ok: false, reason: '请先选择待上传文件' };
  }

  if (candidate.isVirusScanPending) {
    return { ok: false, reason: '文件安全扫描尚未完成，请稍后提交' };
  }

  // 仅校验 MIME 白名单无法替代服务端魔数校验，此处用于提交前快速反馈
  if (!ALLOWED_MIME_TYPES.has(candidate.mimeType)) {
    return { ok: false, reason: `不支持的文件类型：${candidate.mimeType}` };
  }

  if (
    !Number.isSafeInteger(candidate.sizeBytes) ||
    candidate.sizeBytes <= 0 ||
    candidate.sizeBytes > MAX_ATTACHMENT_BYTES
  ) {
    return { ok: false, reason: '文件大小须大于 0 且不超过 5 MiB' };
  }

  return { ok: true };
}
```

## 反例

```ts
// 违规一：参数、字段与返回值命名含糊，嵌套金字塔难以追踪边界
// 违规二：魔法字节数 5242880 与类型字符串散落分支中
// 违规三：复述语法的无效注释无助于理解业务边界
export function check(d: { n?: string; t?: string; s?: number; f?: boolean } | null): boolean {
  // 如果 d 存在
  if (d) {
    // 如果 f 不是 true
    if (!d.f) {
      if (d.t === 'application/pdf' || d.t === 'image/png' || d.t === 'image/jpeg') {
        if (d.s && d.s > 0) {
          if (d.s <= 5242880) {
            return true;
          } else {
            return false;
          }
        }
      }
    }
  }
  return false;
}
```

## 例外与不适用条件

- 本条为【推荐】级规范，不鼓励把 `0`、`1`、`100` 等自然算术基数抽成 `const ONE = 1` 式反效果常量。
- 算法实现中的领域通用单字母变量（如矩阵行列 `i`/`j`、二维坐标 `x`/`y`、贝塞尔曲线参数 `t`）以及与后端/第三方协议严格对齐的字段名无需强行重命名。
- 面向外部发布库的公共 API 可辅以简洁 JSDoc 说明契约与抛错条件，内部高度自明的短函数无需强行堆叠形式化注释模板。

## 检查方式与覆盖边界

- **仅人工评审（`manual-only`）**：静态复杂度指标（如圈复杂度、最大嵌套深度）虽可作为局部辅助提示，但无法衡量标识符是否贴合真实业务语义、常量命名是否准确或注释是否过时。
- **评审重点**：在 PR 审查与重构验收中重点检查新增公共 API 命名、带单位常量收敛、早返回清晰度以及边界注释与当前代码的一致性。
