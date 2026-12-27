# FE-ARCH-001 · Define domain module boundaries, unidirectional dependencies, and stable public exports

**执行摘要** 明确领域模块边界、单向依赖与稳定公共导出入口。

> v0.1.0 · 【推荐】 · Organize frontend code along clear domain and architectural layers with unidirectional dependencies and narrow public entry points, forbidding cross-module deep internal imports and circular dependency cycles.

**适用** 宿主 browser/node/universal；阶段 authoring/build；语言 typescript/javascript (ES2022+ / TypeScript 6.0)

**场景信号** 中大型前端应用的目录分层与业务领域模块组织；共享基础包与业务特性模块的公共导出契约治理

## 正文规定

1. **按职责划清分层与领域边界，维持单向依赖**：
   - 前端工程应清晰区分**应用装配层**（路由入口、布局编排）、**业务领域模块**（围绕业务能力高内聚组织的状态、接口契约与视图）以及**共享基础层**（设计变量、基础 UI 组件、通用契约与纯工具函数）；
   - 依赖方向严格保持单向（装配层 -> 领域层 -> 共享基础层），禁止共享基础层反向依赖具体业务领域，并避免同级业务领域之间形成网状互相引用。
2. **通过收窄的公共导出入口暴露稳定契约**：
   - 每个业务领域模块或内部共享包应提供清晰的公共入口（如受控的 `index.ts` 或 `package.json` 的 `exports` 映射），仅显式具名导出对外承诺稳定的组件、函数与类型；
   - 模块内部实现文件（如 `internal/`、状态细节、私有格式化辅助函数）属于非公开契约，允许作者在不破坏外部调用方的前提下自由重构。
3. **禁止跨模块深层内部路径耦合**：
   - 外部模块消费目标能力时，必须且只能从目标模块的公共导出入口导入，**禁止通过深层相对路径穿透访问对方内部目录**（例如 `../../../orders/internal/price-cache.js`）。
4. **禁止循环依赖并控制桶文件副作用**：
   - 严禁模块间形成 `A -> B -> A` 的循环导入；当多个领域模块需要共享接口类型或校验逻辑时，应将共享契约下沉至共同依赖的基础契约模块；
   - 公共导出入口优先使用显式具名导出（`export { ... }` / `export type { ... }`），避免将含顶层副作用的模块或整套重型依赖无差别 `export *` 塞入巨型单一桶文件，以免拖慢热更新并破坏 Tree-Shaking。

## 验证方法

人工评审 · 仅人工评审

- 核对跨领域模块的 import 路径仅指向目标模块的稳定公共入口（如模块 index 导出或 package.json 的 exports 子路径），未穿透访问对方 internal/、private/ 或深层内部文件
- 核对依赖方向保持单向（应用装配层 -&gt; 业务领域层 -&gt; 共享基础/契约层），共享基础层不存在反向导入特定业务领域代码的情况
- 核对模块之间不存在运行期循环引用（A -&gt; B -&gt; A），跨模块共享的数据模型与常量已下沉至独立的公共契约模块

**例外** 存量耦合代码渐进拆解过渡期或同模块内部单元测试允许受控例外，但须标注退出条件并持续收敛。

**关联规则** [FE-CMP-002](./FE-CMP-002.md)、[FE-ARCH-002](./FE-ARCH-002.md)、[FE-GEN-002](./FE-GEN-002.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-ARCH-001 原条款](../references/09-engineering-architecture.md#fe-arch-001)，读到下一条规则前停止。
