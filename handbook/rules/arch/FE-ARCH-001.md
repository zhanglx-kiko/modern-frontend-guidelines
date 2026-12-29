---
id: FE-ARCH-001
titleZh: 明确领域模块边界、单向依赖与稳定公共导出入口
titleEn: Define domain module boundaries, unidirectional dependencies, and stable public exports
summaryEn: 'Organize frontend code along clear domain and architectural layers with unidirectional dependencies and narrow public entry points, forbidding cross-module deep internal imports and circular dependency cycles.'
level: 推荐
chapter: '17'
domain: ARCH
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - browser
    - node
    - universal
  phases:
    - authoring
    - build
  languages:
    - typescript
    - javascript
  languageVersion: ES2022+ / TypeScript 6.0
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 中大型前端应用的目录分层与业务领域模块组织
    - 共享基础包与业务特性模块的公共导出契约治理
sources:
  - key: google-ts-styleguide
    basis: 'Google TypeScript Style Guide 仅作风格参考（收窄导出面、明确公共 API 边界）；领域分层与禁止深层导入的治理口径为 LX 决策，该来源不直接支撑分层禁令。'
    boundary: 'Google TypeScript Style Guide 属于企业工程风格指南（INDUSTRY），绝不冒充 ECMAScript 或 TypeScript 语言标准；领域分层约束与禁止跨模块深层内部耦合的具体治理口径由凌霄版工程实践确立。'
  - key: lx-engineering-policy
    basis: '凌霄版前端架构治理建议：以清晰的领域归属、单向分层依赖与受控公共导出入口隔离内部实现细节，防止跨模块深层相对路径穿透与运行期循环依赖蔓延。'
    boundary: '本条为【推荐】级架构原则，不强制规定单一固定目录命名模板（如强制叫 features 或 domains），团队可按框架生态选择贴合的分层命名，只要边界清晰且依赖方向可核查。'
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: '本仓库当前未默认内置架构边界或循环依赖静态插件，领域模块归属、单向依赖方向与公共导出收敛需通过架构评审与代码 diff 人工核对（大型业务项目可按需接入依赖图门禁工具）。'
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - '核对跨领域模块的 import 路径仅指向目标模块的稳定公共入口（如模块 index 导出或 package.json 的 exports 子路径），未穿透访问对方 internal/、private/ 或深层内部文件'
    - '核对依赖方向保持单向（应用装配层 -> 业务领域层 -> 共享基础/契约层），共享基础层不存在反向导入特定业务领域代码的情况'
    - '核对模块之间不存在运行期循环引用（A -> B -> A）；纯 import type 双向循环须标明且无值导入混入，共享数据模型与常量已下沉至独立的公共契约模块'
    - '核对公共入口优先采用显式具名导出且无意外顶层副作用，避免无节制 export * 暴露内部辅助实现或破坏 Tree-Shaking'
exceptions:
  allowed: true
  summary: '存量耦合代码渐进拆解过渡期或同模块内部单元测试允许受控例外，但须标注退出条件并持续收敛。'
  conditions:
    - '存量遗留模块拆分过渡期间，可在旧路径保留标记 @deprecated 的受控转发层以分批迁移调用方，并记录清理截止节点'
    - '同一领域模块自身的单元测试允许直接导入该模块内部纯函数以验证局部算法边界，但禁止跨领域测试互相穿透对方内部文件'
  approvalAndVerification: '在模块维护说明或重构评审中记录过渡期兼容导出及其退出计划，变更涉及跨模块依赖时同步复核依赖方向。'
relatedRules:
  - FE-CMP-002
  - FE-ARCH-002
  - FE-GEN-002
keywords:
  zh:
    - 模块边界
    - 单向依赖
    - 公共导出入口
    - 深层导入
    - 循环依赖
    - 架构分层
  en:
    - module boundary
    - unidirectional dependency
    - public exports
    - deep internal import
    - circular dependency
    - layered architecture
---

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
   - 严禁模块间形成运行期 `A -> B -> A` 循环导入；纯类型循环（双向均为 `import type`、编译后无运行期边）可豁免，但须在评审中标明且不得混入值导入，任一方向出现值导入即按运行期循环处理。当多个领域模块需要共享接口类型或校验逻辑时，应将共享契约下沉至共同依赖的基础契约模块；
   - 公共导出入口优先使用显式具名导出（`export { ... }` / `export type { ... }`），避免将含顶层副作用的模块或整套重型依赖无差别 `export *` 塞入巨型单一桶文件；`export *` 是否破坏 Tree-Shaking 取决于模块副作用声明与打包器处理，不得一概断言，须以产物分析为准，拖慢热更新与暴露内部 API 的风险则始终存在。

## 原因与典型错误后果

- **深层内部路径耦合**：一旦多个业务页面直接引用了某模块内部未承诺稳定的私有文件，后续任何目录调整、内部状态重构或文件重命名都会演变为波及全仓的破坏性变更；
- **循环依赖隐患**：在 ESM 实时绑定与打包器模块求值顺序下，循环引用极易触发运行期 `ReferenceError: Cannot access '...' before initialization`、测试加载行为与生产产物不一致，以及难以排查的模块初始化竞态；
- **巨型无边界导出**：随意 `export *` 会把内部草稿函数暴露成事实上的公共 API，并在导入单一工具函数时把整棵无关子树打入首屏产物。

## 正例

```ts
// 1. 底层共享契约：src/shared/contracts/money.ts（无上层业务依赖），
//    经共享契约的公共入口 src/shared/contracts/index.ts 显式导出，消费方不直引 money.ts
export interface MoneyAmount {
  readonly currency: 'CNY' | 'USD';
  readonly minorUnits: number;
}
// src/shared/contracts/index.ts：export type { MoneyAmount } from './money.js';

// 2. 订单领域公共入口：src/modules/orders/index.ts（显式具名导出稳定契约，隐藏 internal/）
export { calculateOrderSummary } from './internal/summary.js';
export type { OrderDraft, OrderSummary } from './internal/types.js';

// 3. 结账领域消费方：src/modules/checkout/checkout-service.ts（仅通过公共入口与共享契约单向依赖）
import { calculateOrderSummary, type OrderDraft } from '../orders/index.js';
import type { MoneyAmount } from '../../shared/contracts/index.js';

export function buildPayableAmount(draft: OrderDraft): MoneyAmount {
  const summary = calculateOrderSummary(draft);
  return summary.total;
}
```

## 反例

```ts
// 以下反例文件为 src/modules/checkout/checkout-service.ts
// 违规 1：结账模块穿透至订单模块私有内部文件，直接耦合未承诺稳定的缓存实现
import { __rawOrderCache } from '../orders/internal/order-cache.js';
// 违规 2：checkout 再反向依赖 orders 公共入口；orders/internal/summary.ts 中另有
//   import { buildPayableAmount } from '../../checkout/checkout-service.js';
// 与本文件的导入构成 orders <-> checkout 双向边（此处只展示本文件一侧）
import { calculateOrderSummary, type OrderDraft } from '../orders/index.js';

export function inspectOrderTotal(orderId: string): string {
  const cachedDraft: OrderDraft | undefined = __rawOrderCache.get(orderId);
  if (!cachedDraft) return '订单不可用';
  return String(calculateOrderSummary(cachedDraft).total);
}
```

上述反例将外部调用方绑定在 `__rawOrderCache` 这一内部实现细节上，同时造成 `orders <-> checkout` 双向循环引用，任何一方重构都会导致连锁破坏或初始化顺序异常。

## 例外与不适用条件

- 极小型单页工具或教学演示工程（文件数极少且无多业务域划分）无需为了形式化分层硬拆多层目录，但仍应避免循环依赖与隐式全局耦合。
- 存量大型前端系统治理阶段，允许通过带 `@deprecated` 注释的临时兼容转发出口分阶段消除深层导入，并明确清理期限。
- 同模块单元测试可按需导入本模块内部纯函数做白盒边界测试，但不应让业务代码复用该内部路径。

## 检查方式与覆盖边界

- **仅人工审核（`manual-only`）**：本手册主仓库当前不内置架构边界插件，模块职责划分与依赖方向需在代码评审和架构设计评审中人工核查。
- 大型前端业务项目可在此基础上按需配置 `package.json#exports` 封装内部路径，或在工程中额外引入依赖边界静态检查工具（如 ESLint import 边界规则或依赖图检测脚本）自动化兜底。
