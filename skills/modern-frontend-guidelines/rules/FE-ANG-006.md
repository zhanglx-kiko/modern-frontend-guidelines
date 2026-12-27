# FE-ANG-006 · Enable strict template type checking in Angular projects

**执行摘要** Angular 工程必须开启严格模板类型检查。

> v1.0.0 · 【强制】 · Enable strictTemplates and strictInjectionParameters in angularCompilerOptions together with TypeScript strict mode; do not disable strict template checks to accommodate legacy template errors.

**适用** 宿主 browser/node/universal；阶段 authoring/build；语言 typescript (TypeScript 6.0 (strict, &gt;=6.0.0 &lt;6.1.0))；框架 Angular 22.x

**场景信号** Angular 22 工程的模板严格编译检查基线

## 正文规定

1. **强制开启严格模板类型检查**（LX 工程约定，见来源边界）：`tsconfig.json` 中的 `angularCompilerOptions` 必须开启 `strictTemplates: true` 与 `strictInjectionParameters: true`（同时配合 TypeScript `strict: true`），禁止为了迁就旧模板报错而关闭严格模板检查。`strictInputAccessModifiers` 为可选加严，不在本条强制范围内，示例中出现时须注明可选。

工具链版本矩阵（Node/TypeScript/RxJS 兼容范围）见 `FE-ENG-001`；订阅与资源释放见 `FE-ANG-002`。

## 验证方法

类型检查 + 人工评审 · 部分自动覆盖（需辅以测试/人工评审）

- 核对 tsconfig.json 的 angularCompilerOptions 是否显式开启 strictTemplates: true 与 strictInjectionParameters: true，未降级关闭

**例外** 禁止为了迁就旧模板报错而关闭严格模板检查，不设豁免。

**关联规则** [FE-ANG-002](./FE-ANG-002.md)、[FE-TS-002](./FE-TS-002.md)、[FE-ENG-001](./FE-ENG-001.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-ANG-006 原条款](../references/04-vue-angular-svelte.md#fe-ang-006)，读到下一条规则前停止。
