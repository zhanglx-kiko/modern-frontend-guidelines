---
id: FE-ANG-006
titleZh: Angular 工程必须开启严格模板类型检查
titleEn: Enable strict template type checking in Angular projects
summaryEn: 'Enable strictTemplates and strictInjectionParameters in angularCompilerOptions together with TypeScript strict mode; do not disable strict template checks to accommodate legacy template errors.'
level: 强制
chapter: '09'
domain: ANG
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
  languageVersion: 'TypeScript 6.0 (strict, >=6.0.0 <6.1.0)'
  frameworks:
    - name: Angular
      version: '22.x'
  metaFrameworks: []
  scenarios:
    - Angular 22 工程的模板严格编译检查基线
sources:
  - key: lx-engineering-policy
    basis: '凌霄版要求开启模板严格类型检查（strictTemplates: true 与 strictInjectionParameters: true）。strictTemplates/strictInjectionParameters 强制开启为 LX 工程约定：来源登记尚无对应 Angular 官方条目，补登记前不得冒充官方要求。'
    boundary: '适用于所有启用 Angular 编译器（ngc）的工程；纯运行时动态拼接模板（极少数定制场景）不在编译期模板检查覆盖范围内。'
verification:
  methods:
    - type
    - manual
  coverage: partial
  coverageSummary: '根仓隔离样板 examples/angular/ 已锁定 Angular 22.3.3、TypeScript 6.0.3 与 strictTemplates: true，并在 scripts/verify-examples.mjs 中验证构建；下游工程是否关闭严格检查须核对 tsconfig 人工评审。'
  checkers: []
  fixtures: []
  tests:
    - scripts/verify-examples.mjs
  manualReviewPoints:
    - '核对 tsconfig.json 的 angularCompilerOptions 是否显式开启 strictTemplates: true 与 strictInjectionParameters: true，未降级关闭'
exceptions:
  allowed: false
  summary: '禁止为了迁就旧模板报错而关闭严格模板检查，不设豁免。'
  conditions:
    - '非豁免情形：strictInputAccessModifiers 为可选加严，不在本条强制范围内，示例中出现时须注明可选'
  approvalAndVerification: '存量模板报错须逐项修复或登记待修清单，不得以关闭 strictTemplates 代替修复；CI 中 ng build / ngc 须带严格基线运行。'
relatedRules:
  - FE-ANG-002
  - FE-TS-002
  - FE-ENG-001
keywords:
  zh:
    - strictTemplates
    - 严格模板检查
    - strictInjectionParameters
    - Angular编译基线
  en:
    - strictTemplates
    - strict template checking
    - strictInjectionParameters
    - angular compiler baseline
---

## 正文规定

1. **强制开启严格模板类型检查**（LX 工程约定，见来源边界）：`tsconfig.json` 中的 `angularCompilerOptions` 必须开启 `strictTemplates: true` 与 `strictInjectionParameters: true`（同时配合 TypeScript `strict: true`），禁止为了迁就旧模板报错而关闭严格模板检查。`strictInputAccessModifiers` 为可选加严，不在本条强制范围内，示例中出现时须注明可选。

工具链版本矩阵（Node/TypeScript/RxJS 兼容范围）见 `FE-ENG-001`；订阅与资源释放见 `FE-ANG-002`。

## 原因与典型错误后果

- **关闭 `strictTemplates` 放过模板类型缺陷**：若关闭严格模板检查，模板中的空值解引用、错误 `@Input` 类型传入、错写事件载荷类型将在编译期静默通过，最终在线上运行期才暴露为 `TypeError` 或错位渲染。

## 正例

配合 `tsconfig.json` 中的严格 Angular 编译基线（其中 `strictInputAccessModifiers` 为可选加严，非本条强制项）：

```json
{
  "compilerOptions": {
    "strict": true
  },
  "angularCompilerOptions": {
    "strictInjectionParameters": true,
    "strictInputAccessModifiers": true,
    "strictTemplates": true
  }
}
```

## 反例

```json
{
  "compilerOptions": {
    "strict": false
  },
  "angularCompilerOptions": {
    "strictTemplates": false
  }
}
```

上述反例为迁就旧模板报错关闭严格检查：模板空值解引用与错误输入类型全部静默通过编译。

## 例外与不适用条件

- **纯运行时动态拼接模板**：极少数定制场景下运行时拼接的模板不在编译期模板检查覆盖范围内，须以运行时校验与测试兜底，不得据此关闭全工程严格基线。
- **非 Angular 工程**：本条只约束启用 Angular 编译器（ngc）的工程。

## 检查方式与覆盖边界

- **当前校验状态（`partial`）**：本仓库在隔离依赖子项目 `examples/angular/` 中实装了 Angular `22.3.3`、TypeScript `6.0.3` 与 `strictTemplates: true`，并通过 `scripts/verify-examples.mjs` 执行构建验证。
- **下游工程补充手段与覆盖边界**：下游 Angular 22 工程应将 `ng build` / `ngc`（含 `strictTemplates: true`）纳入 CI 阻断门禁；核对 `tsconfig.json` 未降级关闭严格选项靠人工评审。
