# FE-GEN-002 · Maintain semantic naming, named constants, shallow branching, and intent-focused comments

**执行摘要** 保持语义化命名、收敛魔法常量与分支嵌套，注释说明意图与边界。

> v1.0.1 · 【推荐】 · Use domain-clear names, extract unexplained magic constants, flatten deep conditional nesting with guard clauses, and write comments explaining intent, invariants, and boundaries rather than restating code syntax.

**适用** 宿主 browser/node/worker/universal；阶段 authoring/test；语言 javascript/typescript/html/css

**场景信号** 业务逻辑编排、状态转换与公共工具模块编写；团队长期维护与 AI 智能体协同生成代码评审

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

## 验证方法

人工评审 · 仅人工评审

- 核对布尔值、函数与领域类型命名是否直接表达业务含义与单位，避免无意义缩写（如 data2、flag、tmp）
- 核对重复出现或承载业务/协议阈值的字面量（超时毫秒数、字节上限、状态码）是否已收敛为带单位后缀的具名常量
- 核对存在多层嵌套 if/else 的函数是否可通过卫语句（早返回）或拆分子函数降低认知负担

**例外** 不要求为显而易见的数学基数、数组下标或外部既定协议字段强行包装无意义常量或冗余长名，保持可读性收益大于抽象成本。

**关联规则** [FE-GEN-001](./FE-GEN-001.md)、[FE-ARCH-001](./FE-ARCH-001.md)、[FE-GEN-003](./FE-GEN-003.md)、[FE-GEN-004](./FE-GEN-004.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-GEN-002 原条款](../references/01-foundations-html-css.md#fe-gen-002)，读到下一条规则前停止。
